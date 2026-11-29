// Best-effort per-instance limiter. Good enough to stop casual abuse of the owner's key;
// swap for a shared store (e.g. Upstash Redis) if traffic grows.
const WINDOW_MS = 60 * 60 * 1000;
const hits = new Map<string, number[]>();

export function allow(key: string, limit = Number(process.env.RATE_LIMIT_PER_HOUR ?? 12)): boolean {
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((t) => now - t < WINDOW_MS);
  if (recent.length >= limit) {
    hits.set(key, recent);
    return false;
  }
  recent.push(now);
  hits.set(key, recent);
  if (hits.size > 5000) hits.clear();
  return true;
}
