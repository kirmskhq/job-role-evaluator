/**
 * Caches finished reports for public job ads, so the same ad isn't sent to the model twice.
 * - Key: SHA-256 of the normalised job ad text plus the model and prompt version. The ad text itself is not stored.
 * - Reports made with a CV are personal and are NEVER cached.
 * - Entries expire after CACHE_TTL_DAYS (default 7).
 */
import { createHash } from "node:crypto";
import { SYSTEM_PROMPT } from "./prompt";
import { redis, redisConfigured } from "./redis";
import { ReportSchema, type Report } from "./schema";

const TTL_SECONDS = Math.round(Number(process.env.CACHE_TTL_DAYS ?? 7) * 86_400);
const memory = new Map<string, { report: Report; exp: number }>();

export function cacheKey(adText: string, model: string): string {
  const normalised = adText.toLowerCase().replace(/\s+/g, " ").trim();
  const h = createHash("sha256").update(`${model}\n${SYSTEM_PROMPT}\n${normalised}`).digest("hex");
  return `jre:report:${h.slice(0, 40)}`;
}

export async function getCached(key: string): Promise<Report | null> {
  if (TTL_SECONDS <= 0) return null;
  try {
    if (!redisConfigured()) {
      const hit = memory.get(key);
      return hit && hit.exp > Date.now() ? hit.report : null;
    }
    const [raw] = await redis([["GET", key]]);
    if (typeof raw !== "string") return null;
    const parsed = ReportSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : null;
  } catch (e) {
    console.error("[cache] read failed", e);
    return null;
  }
}

export async function setCached(key: string, report: Report): Promise<void> {
  if (TTL_SECONDS <= 0) return;
  try {
    if (!redisConfigured()) {
      memory.set(key, { report, exp: Date.now() + TTL_SECONDS * 1000 });
      if (memory.size > 500) memory.clear();
      return;
    }
    await redis([["SET", key, JSON.stringify(report), "EX", String(TTL_SECONDS)]]);
  } catch (e) {
    console.error("[cache] write failed", e);
  }
}
