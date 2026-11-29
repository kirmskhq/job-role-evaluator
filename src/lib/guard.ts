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

const REDIS_URL = process.env.UPSTASH_REDIS_REST_URL ?? process.env.KV_REST_API_URL;
const REDIS_TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN ?? process.env.KV_REST_API_TOKEN;

const memory = new Map<string, { n: number; exp: number }>();

async function incr(key: string, ttlSeconds: number): Promise<number> {
  if (REDIS_URL && REDIS_TOKEN) {
    const res = await fetch(`${REDIS_URL.replace(/\/+$/, "")}/pipeline`, {
      method: "POST",
      headers: { authorization: `Bearer ${REDIS_TOKEN}`, "content-type": "application/json" },
      body: JSON.stringify([
        ["INCR", key],
        ["EXPIRE", key, String(ttlSeconds), "NX"],
      ]),
      signal: AbortSignal.timeout(3000),
    });
    if (!res.ok) throw new Error(`Redis error ${res.status}`);
    const [first] = (await res.json()) as { result?: number; error?: string }[];
    if (typeof first?.result !== "number") throw new Error(`Redis error: ${first?.error}`);
    return first.result;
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

  if ((await incr(`jre:ip:${ip}:${hour}`, 3600)) > perHour) return "visitor";
  if ((await incr(`jre:day:${day}`, 86_400)) > perDay) return "daily";
  return "ok";
}

export function storeIsShared(): boolean {
  return Boolean(REDIS_URL && REDIS_TOKEN);
}
