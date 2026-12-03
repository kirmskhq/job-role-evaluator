/**
 * Report evals: runs every case in evals/cases.ts through the real model and scores the reports
 * with src/lib/report-checks.ts. Needs the same model settings as the app (LLM_API_KEY, or ANTHROPIC_API_KEY).
 *
 *   npm run eval                     all cases
 *   npm run eval -- cv-stretch ...   only these case ids
 *
 * Exits non-zero on any critical failure or when the score is below PASS_SCORE.
 * Results are written to evals/results/ (git-ignored) and, in GitHub Actions, to the job summary.
 */
import { appendFileSync, mkdirSync, writeFileSync } from "node:fs";
import { activeModel, generateReport, LlmError, provider } from "../src/lib/llm";
import { checkReport, PASS_SCORE, runPasses, score, type CheckResult } from "../src/lib/report-checks";
import type { Report } from "../src/lib/schema";
import { CASES } from "./cases";

type CaseResult = { id: string; seconds: number; checks: CheckResult[]; report?: Report; error?: string };

const BUSY_RETRY_MS = 15_000;

async function generate(ad: string, cv?: string): Promise<Report> {
  try {
    return await generateReport(ad, cv);
  } catch (e) {
    if (e instanceof LlmError && e.kind === "busy") {
      await new Promise((r) => setTimeout(r, BUSY_RETRY_MS));
      return generateReport(ad, cv);
    }
    throw e;
  }
}

async function main() {
  if (!provider()) {
    console.error("No model key: set LLM_API_KEY (OpenAI-compatible) or ANTHROPIC_API_KEY, as for the app.");
    process.exit(2);
  }
  const ids = process.argv.slice(2);
  const unknown = ids.filter((id) => !CASES.some((c) => c.id === id));
  if (unknown.length) {
    console.error(`Unknown case id(s): ${unknown.join(", ")}`);
    process.exit(2);
  }
  const cases = ids.length ? CASES.filter((c) => ids.includes(c.id)) : CASES;
  console.log(`Model: ${activeModel()} · ${cases.length} case(s)\n`);

  const results: CaseResult[] = [];
  for (const c of cases) {
    const started = Date.now();
    let result: CaseResult;
    try {
      const report = await generate(c.ad, c.cv);
      result = { id: c.id, seconds: 0, report, checks: checkReport(report, c.ad, Boolean(c.cv), c.expect) };
    } catch (e) {
      if (e instanceof LlmError && e.kind === "config") throw e; // a wrong key fails every case; stop now
      const error = e instanceof Error ? e.message : String(e);
      result = { id: c.id, seconds: 0, error, checks: [{ id: "report", critical: true, pass: false, detail: error }] };
    }
    result.seconds = Math.round((Date.now() - started) / 100) / 10;
    results.push(result);
    const failed = result.checks.filter((k) => !k.pass);
    const mark = failed.some((k) => k.critical) ? "FAIL" : failed.length ? "warn" : "ok  ";
    console.log(`${mark} ${c.id} (${result.seconds}s)`);
    for (const k of failed) console.log(`     ${k.critical ? "critical" : "style   "} ${k.id}: ${k.detail ?? ""}`);
  }

  const total = score(results.flatMap((r) => r.checks));
  const passes = runPasses(total);
  const line = `${passes ? "PASS" : "FAIL"}: ${total.passed}/${total.total} checks (${(total.score * 100).toFixed(1)}%, bar ${PASS_SCORE * 100}%), ${total.criticalFailures} critical failure(s)`;
  console.log(`\n${line}`);

  mkdirSync("evals/results", { recursive: true });
  const file = `evals/results/${new Date().toISOString().replace(/[:.]/g, "-")}.json`;
  writeFileSync(file, JSON.stringify({ model: activeModel(), score: total, passes, results }, null, 2));
  console.log(`Details: ${file}`);

  if (process.env.GITHUB_STEP_SUMMARY) {
    const rows = results.map((r) => {
      const s = score(r.checks);
      const failed = r.checks.filter((k) => !k.pass).map((k) => `${k.critical ? "**" : ""}${k.id}${k.critical ? "**" : ""}`);
      return `| ${r.id} | ${s.passed}/${s.total} | ${failed.join(", ") || "none"} | ${r.seconds}s |`;
    });
    appendFileSync(
      process.env.GITHUB_STEP_SUMMARY,
      [`## Report evals: ${line}`, "", `Model: \`${activeModel()}\``, "", "| Case | Checks | Failed (bold = critical) | Time |", "|---|---|---|---|", ...rows, ""].join("\n"),
    );
  }
  process.exit(passes ? 0 : 1);
}

main().catch((e) => {
  console.error(e);
  process.exit(2);
});
