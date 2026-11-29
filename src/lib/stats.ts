/**
 * Anonymous usage stats for research (e.g. most common role profiles).
 * Only coarse fields taken from the finished report (plus the visitor's country code) are kept.
 * Never the ad text, the CV, IPs, cities or exact times.
 */
import { redis, redisConfigured } from "./redis";
import type { Report } from "./schema";

export const STAT_FIELDS = [
  "role_family",
  "seniority",
  "industry",
  "region",
  "country",
  "work_mode",
  "salary_band",
  "visitor_country",
  "cv",
  "source",
] as const;
type StatField = (typeof STAT_FIELDS)[number];
export type StatEvent = Record<StatField, string> & { day: string };

const MAX_EVENTS = 50_000;
const memoryEvents: StatEvent[] = [];

function tidy(v: string | null | undefined): string {
  const s = (v ?? "").trim().replace(/\s+/g, " ").slice(0, 40);
  return s ? s[0].toUpperCase() + s.slice(1) : "Unknown";
}

/** e.g. 97,500 GBP -> "GBP 90k–100k"; 2.4M RUB -> "RUB 2M–3M". */
export function salaryBand(low: number, high: number, currency: string): string {
  const mid = (low + high) / 2;
  if (!Number.isFinite(mid) || mid <= 0) return "Unknown";
  const mag = 10 ** Math.floor(Math.log10(mid));
  const lo = Math.floor(mid / mag) * mag;
  const fmt = (n: number) => (n >= 1e6 ? `${n / 1e6}M` : n >= 1e3 ? `${n / 1e3}k` : String(n));
  return `${currency.toUpperCase()} ${fmt(lo)}–${fmt(lo + mag)}`;
}

/** visitorCountry: 2-letter code from the hosting provider's geo header (country only, never city or IP). */
export function toEvent(r: Report, cvProvided: boolean, source: "text" | "url", visitorCountry?: string | null): StatEvent {
  return {
    day: new Date().toISOString().slice(0, 10),
    role_family: tidy(r.role_family),
    seniority: tidy(r.seniority),
    industry: tidy(r.industry),
    country: tidy(r.country),
    region: tidy(r.region),
    work_mode: tidy(r.work_mode),
    visitor_country: /^[A-Z]{2}$/i.test(visitorCountry ?? "") ? visitorCountry!.toUpperCase() : "Unknown",
    salary_band: salaryBand(r.salary.low, r.salary.high, r.salary.currency),
    cv: cvProvided ? "Yes" : "No",
    source: source === "url" ? "Link" : "Pasted text",
  };
}

export async function recordEvent(e: StatEvent): Promise<void> {
  if (process.env.STATS_DISABLED === "1") return;
  try {
    if (!redisConfigured()) {
      memoryEvents.unshift(e);
      memoryEvents.length = Math.min(memoryEvents.length, 1000);
      return;
    }
    const json = JSON.stringify(e);
    await redis([
      ["LPUSH", "jre:events", json],
      ["LTRIM", "jre:events", "0", String(MAX_EVENTS - 1)],
      ["INCR", "jre:total"],
      ...STAT_FIELDS.map((f) => ["HINCRBY", `jre:count:${f}`, e[f], "1"]),
    ]);
  } catch (err) {
    console.error("[stats] could not record", err); // never break the user's request
  }
}

export type StatsSummary = {
  total: number;
  counts: Record<StatField, [string, number][]>;
  recent: StatEvent[];
};

function pairs(flat: unknown): [string, number][] {
  const arr = Array.isArray(flat) ? (flat as string[]) : [];
  const out: [string, number][] = [];
  for (let i = 0; i + 1 < arr.length; i += 2) out.push([arr[i], Number(arr[i + 1])]);
  return out.sort((a, b) => b[1] - a[1]);
}

export async function readStats(): Promise<StatsSummary> {
  if (!redisConfigured()) {
    const counts = Object.fromEntries(
      STAT_FIELDS.map((f) => {
        const m = new Map<string, number>();
        for (const e of memoryEvents) m.set(e[f], (m.get(e[f]) ?? 0) + 1);
        return [f, [...m].sort((a, b) => b[1] - a[1])];
      }),
    ) as StatsSummary["counts"];
    return { total: memoryEvents.length, counts, recent: memoryEvents.slice(0, 50) };
  }
  const res = await redis([
    ["GET", "jre:total"],
    ["LRANGE", "jre:events", "0", "49"],
    ...STAT_FIELDS.map((f) => ["HGETALL", `jre:count:${f}`]),
  ]);
  const [total, recent, ...hashes] = res;
  return {
    total: Number(total ?? 0),
    recent: ((recent as string[]) ?? []).map((s) => JSON.parse(s) as StatEvent),
    counts: Object.fromEntries(STAT_FIELDS.map((f, i) => [f, pairs(hashes[i])])) as StatsSummary["counts"],
  };
}
