import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";
import { SYSTEM_PROMPT } from "./prompt";
import { ReportSchema, type Report } from "./schema";

export class LlmError extends Error {
  constructor(
    message: string,
    public kind: "busy" | "config" | "bad_output" | "other" = "other",
  ) {
    super(message);
  }
}

// Default OpenAI-compatible provider: Groq running GPT-OSS 120B.
const DEFAULT_BASE_URL = "https://api.groq.com/openai/v1";
const DEFAULT_MODEL = "openai/gpt-oss-120b";
const baseUrl = () => process.env.LLM_BASE_URL || DEFAULT_BASE_URL;
const modelName = () => process.env.LLM_MODEL || DEFAULT_MODEL;

/**
 * Which provider to use:
 * - "openai": any OpenAI-compatible API. Needs LLM_API_KEY; LLM_BASE_URL and LLM_MODEL default to Groq + GPT-OSS 120B
 *   (set them to switch, e.g. to NeuralDeep).
 * - "anthropic": Claude API. Needs ANTHROPIC_API_KEY.
 * Default: "openai" when LLM_API_KEY is set, else "anthropic" when ANTHROPIC_API_KEY is set.
 */
/** Identifies the model in use (for cache keys). */
export function activeModel(): string {
  return provider() === "anthropic"
    ? `anthropic:${process.env.ANTHROPIC_MODEL || "claude-opus-5-5"}`
    : `${baseUrl()}:${modelName()}`;
}

export function provider(): "openai" | "anthropic" | null {
  const p = process.env.LLM_PROVIDER?.toLowerCase();
  if (p === "openai" || p === "anthropic") return p;
  if (process.env.LLM_API_KEY) return "openai";
  if (process.env.ANTHROPIC_API_KEY) return "anthropic";
  return null;
}

function userMessage(ad: string, cv?: string) {
  return cv
    ? `<job_ad>\n${ad}\n</job_ad>\n\n<candidate_cv>\n${cv}\n</candidate_cv>`
    : `<job_ad>\n${ad}\n</job_ad>\n\n(No CV provided.)`;
}

export async function generateReport(ad: string, cv?: string): Promise<Report> {
  return provider() === "openai" ? viaOpenAICompatible(ad, cv) : viaAnthropic(ad, cv);
}

async function viaAnthropic(ad: string, cv?: string): Promise<Report> {
  const client = new Anthropic();
  try {
    const response = await client.beta.messages.parse({
      model: process.env.ANTHROPIC_MODEL || "claude-opus-5-5",
      max_tokens: 8000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      output_config: { effort: "low", format: betaZodOutputFormat(ReportSchema) },
      system: SYSTEM_PROMPT,
      messages: [{ role: "user", content: userMessage(ad, cv) }],
    });
    if (response.stop_reason === "refusal" || !response.parsed_output) {
      throw new LlmError("No usable report", "bad_output");
    }
    return response.parsed_output;
  } catch (e) {
    if (e instanceof LlmError) throw e;
    if (e instanceof Anthropic.RateLimitError) throw new LlmError("Rate limited", "busy");
    if (e instanceof Anthropic.AuthenticationError) throw new LlmError("Bad Anthropic key", "config");
    throw e;
  }
}

// Remembered per server instance so we only probe once for response_format support.
let jsonModeSupported = true;

const JSON_SCHEMA = JSON.stringify(z.toJSONSchema(ReportSchema));

function extractJson(text: string): unknown {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  const body = fenced ? fenced[1] : text;
  const start = body.indexOf("{");
  const end = body.lastIndexOf("}");
  if (start < 0 || end < start) throw new Error("no JSON object");
  return JSON.parse(body.slice(start, end + 1));
}

async function chat(messages: { role: string; content: string }[], jsonMode: boolean): Promise<Response> {
  const base = baseUrl().replace(/\/+$/, "");
  const model = modelName();
  return fetch(`${base}/chat/completions`, {
    method: "POST",
    signal: AbortSignal.timeout(55_000),
    headers: { "content-type": "application/json", authorization: `Bearer ${process.env.LLM_API_KEY}` },
    body: JSON.stringify({
      model,
      temperature: 0.2,
      max_tokens: 8000,
      messages,
      // GPT-OSS models think before answering; keep that short for speed.
      ...(model.includes("gpt-oss") ? { reasoning_effort: process.env.LLM_REASONING_EFFORT || "low" } : {}),
      ...(jsonMode ? { response_format: { type: "json_object" } } : {}),
    }),
  });
}

async function viaOpenAICompatible(ad: string, cv?: string): Promise<Report> {
  if (!process.env.LLM_API_KEY) throw new LlmError("LLM_API_KEY is not set", "config");
  const messages = [
    {
      role: "system",
      content: `${SYSTEM_PROMPT}\n\nReply with a single JSON object only, no prose, matching this JSON Schema:\n${JSON_SCHEMA}`,
    },
    { role: "user", content: userMessage(ad, cv) },
  ];

  let jsonMode = jsonModeSupported;
  for (let attempt = 0; attempt < 2; attempt++) {
    let res = await chat(messages, jsonMode);
    if (res.status === 400 && jsonMode) {
      // Some OpenAI-compatible providers don't support response_format; retry without it.
      jsonMode = false;
      res = await chat(messages, jsonMode);
      if (res.ok) jsonModeSupported = false;
    }
    if (res.status === 401 || res.status === 403) throw new LlmError(`Provider auth failed (${res.status})`, "config");
    if (res.status === 429 || res.status >= 500) throw new LlmError(`Provider busy (${res.status})`, "busy");
    if (!res.ok) throw new LlmError(`Provider error ${res.status}: ${(await res.text()).slice(0, 300)}`);

    const data = await res.json();
    const content: string = data?.choices?.[0]?.message?.content ?? "";
    let problem: string;
    try {
      const parsed = ReportSchema.safeParse(extractJson(content));
      if (parsed.success) return parsed.data;
      problem = parsed.error.issues.slice(0, 5).map((i) => `${i.path.join(".")}: ${i.message}`).join("; ");
    } catch (e) {
      problem = `invalid JSON (${(e as Error).message})`;
    }
    // One repair round: show the model what was wrong.
    messages.push({ role: "assistant", content });
    messages.push({ role: "user", content: `That reply didn't match the schema: ${problem}. Reply again with the corrected JSON object only.` });
  }
  throw new LlmError("Model output didn't match the schema", "bad_output");
}
