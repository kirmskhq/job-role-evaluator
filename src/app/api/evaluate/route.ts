import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { NextResponse } from "next/server";
import { z } from "zod";
import { fetchAdText, FetchAdError } from "@/lib/fetch-ad";
import { SYSTEM_PROMPT } from "@/lib/prompt";
import { allow } from "@/lib/rate-limit";
import { SAMPLE_REPORT } from "@/lib/sample";
import { ReportSchema } from "@/lib/schema";

export const runtime = "nodejs";
export const maxDuration = 60;

const MAX_CHARS = 30_000;
const Body = z.object({ text: z.string().optional(), url: z.string().optional() });

function fail(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return fail("Something went wrong with the request.", 400);

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  if (!allow(ip)) return fail("You've hit the hourly limit. Please try again a bit later.", 429);

  let adText = parsed.data.text?.trim() ?? "";
  if (!adText && parsed.data.url) {
    try {
      adText = await fetchAdText(parsed.data.url.trim());
    } catch (e) {
      return fail(e instanceof FetchAdError ? e.message : "We couldn't open that link. Paste the ad text instead.", 422);
    }
  }
  if (adText.length < 80) return fail("Paste a bit more of the job ad so there's enough to work with.", 400);
  adText = adText.slice(0, MAX_CHARS);

  // No key configured (local preview): return the sample so the UI can be explored.
  if (!process.env.ANTHROPIC_API_KEY) {
    return NextResponse.json({ report: SAMPLE_REPORT, demo: true });
  }

  const client = new Anthropic();
  try {
    const response = await client.beta.messages.parse({
      model: process.env.ANTHROPIC_MODEL ?? "claude-opus-5-5",
      max_tokens: 8000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      output_config: { effort: "low", format: betaZodOutputFormat(ReportSchema) },
      system: SYSTEM_PROMPT,
      messages: [{ role: "user", content: `<job_ad>\n${adText}\n</job_ad>` }],
    });
    if (response.stop_reason === "refusal" || !response.parsed_output) {
      return fail("We couldn't evaluate this ad. Try pasting the text again.", 502);
    }
    return NextResponse.json({ report: response.parsed_output });
  } catch (e) {
    if (e instanceof Anthropic.RateLimitError) return fail("The service is busy right now. Please try again in a minute.", 503);
    if (e instanceof Anthropic.AuthenticationError) {
      console.error("Anthropic auth error: check ANTHROPIC_API_KEY");
      return fail("The service isn't configured correctly yet.", 500);
    }
    console.error(e);
    return fail("Something went wrong while evaluating the ad. Please try again.", 500);
  }
}
