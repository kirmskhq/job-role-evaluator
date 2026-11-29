/**
 * Abuse protection for the owner's API key:
 * 1. Cloudflare Turnstile (human check) when TURNSTILE_SECRET_KEY is set.
 * 2. Per-visitor hourly limit (RATE_LIMIT_PER_HOUR, default 10).
 * 3. Global daily cap on model calls (DAILY_LIMIT, default 200), so the bill can't run away.
 *
 * Counters live in Upstash Redis when UPSTASH_REDIS_REST_URL/TOKEN (or Vercel's KV_REST_API_URL/TOKEN)
 * are set, so limits hold across all serverless instances. Without them, an in-memory fallback is used
 * (fine for local dev, NOT safe in production).
 */

import { createHash } from "node:crypto";
import { redis, redisConfigured } from "./redis";

/** IPs are never stored as-is: counters use a salted hash that expires within the hour. */
function hashIp(ip: string): string {
  const salt = process.env.RATE_LIMIT_SALT || "job-role-evaluator";
  return createHash("sha256").update(`${salt}:${ip}`).digest("hex").slice(0, 24);
}

const memory = new Map<string, { n: number; exp: number }>();

async function incr(key: string, ttlSeconds: number): Promise<number> {
  if (redisConfigured()) {
    const [n] = await redis([
      ["INCR", key],
      ["EXPIRE", key, String(ttlSeconds), "NX"],
    ]);
    if (typeof n !== "number") throw new Error("Redis INCR failed");
    return n;
  }
  const now = Date.now();
  const cur = memory.get(key);
  const entry = cur && cur.exp > now ? cur : { n: 0, exp: now + ttlSeconds * 1000 };
  entry.n += 1;
  memory.set(key, entry);
  if (memory.size > 10_000) memory.clear();
  return entry.n;
}

export async function verifyHuman(token: string | undefined, ip: string): Promise<boolean> {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) return true; // not configured (local dev)
  if (!token) return false;
  const body = new URLSearchParams({ secret, response: token, remoteip: ip });
  const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
    method: "POST",
    body,
    signal: AbortSignal.timeout(5000),
  }).catch(() => null);
  if (!res?.ok) return false;
  const data = (await res.json()) as { success?: boolean };
  return data.success === true;
}

export type LimitResult = "ok" | "visitor" | "daily";

export async function takeQuota(ip: string): Promise<LimitResult> {
  const perHour = Number(process.env.RATE_LIMIT_PER_HOUR ?? 10);
  const perDay = Number(process.env.DAILY_LIMIT ?? 200);
  const now = new Date();
  const hour = now.toISOString().slice(0, 13);
  const day = now.toISOString().slice(0, 10);

  if ((await incr(`jre:ip:${hashIp(ip)}:${hour}`, 3600)) > perHour) return "visitor";
  if ((await incr(`jre:day:${day}`, 86_400)) > perDay) return "daily";
  return "ok";
}

export const storeIsShared = redisConfigured;
