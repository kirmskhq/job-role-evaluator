// Minimal Upstash Redis REST client (no extra dependency).
// Uses UPSTASH_REDIS_REST_URL/TOKEN, or the KV_REST_API_URL/TOKEN that Vercel's Upstash integration sets.
const URL_ = process.env.UPSTASH_REDIS_REST_URL ?? process.env.KV_REST_API_URL;
const TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN ?? process.env.KV_REST_API_TOKEN;

export function redisConfigured(): boolean {
  return Boolean(URL_ && TOKEN);
}

/** Runs commands in one round trip and returns each result. Throws on any error. */
export async function redis(commands: string[][]): Promise<unknown[]> {
  if (!URL_ || !TOKEN) throw new Error("Redis is not configured");
  const res = await fetch(`${URL_.replace(/\/+$/, "")}/pipeline`, {
    method: "POST",
    headers: { authorization: `Bearer ${TOKEN}`, "content-type": "application/json" },
    body: JSON.stringify(commands),
    signal: AbortSignal.timeout(3000),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Redis error ${res.status}`);
  const out = (await res.json()) as { result?: unknown; error?: string }[];
  const err = out.find((r) => r.error);
  if (err) throw new Error(`Redis error: ${err.error}`);
  return out.map((r) => r.result);
}
