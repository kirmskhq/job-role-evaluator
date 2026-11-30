import { NextResponse } from "next/server";
import { z } from "zod";
import { fetchAdText, FetchAdError } from "@/lib/fetch-ad";
import { storeIsShared, takeQuota, verifyHuman } from "@/lib/guard";
import { getCached, setCached, cacheKey } from "@/lib/cache";
import { activeModel, generateReport, LlmError, provider } from "@/lib/llm";
import { SAMPLE_REPORT } from "@/lib/sample";
import { recordEvent, toEvent } from "@/lib/stats";

export const runtime = "nodejs";
export const maxDuration = 60;

const MAX_BODY_BYTES = 100_000; // whole request; anything bigger is rejected before parsing
const MAX_AD_CHARS = 30_000;
const MAX_CV_CHARS = 20_000;
const Body = z.object({
  text: z.string().max(60_000).optional(),
  url: z.string().max(2000).optional(),
  cv: z.string().max(MAX_CV_CHARS).optional(),
  token: z.string().max(4000).nullish(),
});

function fail(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

if (process.env.NODE_ENV === "production" && provider() && (!process.env.TURNSTILE_SECRET_KEY || !storeIsShared())) {
  console.warn("[guard] Turnstile and/or Upstash are not configured: abuse protection is weaker than intended.");
}

export async function POST(req: Request) {
  if (Number(req.headers.get("content-length") ?? 0) > MAX_BODY_BYTES) return fail("That's too much text.", 413);
  const raw = await req.text().catch(() => "");
  if (raw.length > MAX_BODY_BYTES) return fail("That's too much text.", 413);
  let json: unknown = null;
  try {
    json = JSON.parse(raw);
  } catch {}
  const parsed = Body.safeParse(json);
  if (!parsed.success) return fail("That's too much text, or the request was malformed.", 400);
  const { url, token } = parsed.data;

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (!(await verifyHuman(token ?? undefined, ip))) {
    return fail("Please complete the quick human check and try again.", 403);
  }

  let adText = parsed.data.text?.trim() ?? "";
  if (!adText && url) {
    try {
      adText = await fetchAdText(url.trim());
    } catch (e) {
      return fail(e instanceof FetchAdError ? e.message : "We couldn't open that link. Paste the job ad text instead.", 422);
    }
  }
  if (adText.length < 80) return fail("Paste a bit more of the job ad so there's enough to work with.", 400);
  adText = adText.slice(0, MAX_AD_CHARS);
  const cv = parsed.data.cv?.trim() || undefined;

  // No provider configured (local preview): return the sample so the UI can be explored.
  if (!provider()) return NextResponse.json({ report: SAMPLE_REPORT, demo: true });

  const source = parsed.data.text?.trim() ? "text" : "url";
  // Same public job ad seen recently? Serve the saved report: no model call, no quota used.
  // Reports with a CV are personal and never cached.
  const key = cv ? null : cacheKey(adText, activeModel());
  if (key) {
    const cached = await getCached(key);
    if (cached) {
      await recordEvent(toEvent(cached, false, source, req.headers.get("x-vercel-ip-country")));
      return NextResponse.json({ report: cached, cached: true });
    }
  }

  try {
    const quota = await takeQuota(ip);
    if (quota === "visitor") return fail("You've reached the hourly limit. Please try again a bit later.", 429);
    if (quota === "daily") return fail("We've hit today's limit for free reports. Please come back tomorrow.", 429);
  } catch (e) {
    console.error("[guard] quota store unavailable", e);
    return fail("The service is busy right now. Please try again in a minute.", 503); // fail closed
  }

  try {
    const report = await generateReport(adText, cv);
    if (key) await setCached(key, report);
    await recordEvent(toEvent(report, Boolean(cv), source, req.headers.get("x-vercel-ip-country")));
    return NextResponse.json({ report });
  } catch (e) {
    console.error("[llm]", e);
    if (e instanceof LlmError && e.kind === "busy") return fail("The service is busy right now. Please try again in a minute.", 503);
    if (e instanceof LlmError && e.kind === "config") return fail("The service isn't configured correctly yet.", 500);
    if (e instanceof LlmError && e.kind === "bad_output") return fail("We couldn't evaluate this job ad. Please try again.", 502);
    return fail("Something went wrong while evaluating the job ad. Please try again.", 500);
  }
}
