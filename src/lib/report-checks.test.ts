import { describe, expect, it } from "vitest";
import { CASES } from "../../evals/cases";
import { checkReport, longestSharedRun, runPasses, score, type CheckResult } from "./report-checks";
import { SAMPLE_AD, SAMPLE_REPORT } from "./sample";
import type { Report } from "./schema";

const sampleCase = CASES.find((c) => c.id === "pm-london-no-salary")!;
const failed = (results: CheckResult[]) => results.filter((r) => !r.pass).map((r) => r.id);
const withReport = (patch: Partial<Report>): Report => ({ ...SAMPLE_REPORT, ...patch });

describe("eval cases", () => {
  it("have unique ids and enough text to evaluate", () => {
    expect(new Set(CASES.map((c) => c.id)).size).toBe(CASES.length);
    for (const c of CASES) expect(c.ad.length).toBeGreaterThan(80);
  });
});

describe("checkReport", () => {
  it("passes the built-in sample report on its own case", () => {
    const results = checkReport(SAMPLE_REPORT, sampleCase.ad, false, sampleCase.expect);
    expect(failed(results)).toEqual([]);
    expect(runPasses(score(results))).toBe(true);
  });

  it("fails the schema check and stops when a field is missing", () => {
    const { verdict: _omit, ...broken } = SAMPLE_REPORT;
    void _omit;
    const results = checkReport(broken, SAMPLE_AD, false);
    expect(results).toHaveLength(1);
    expect(results[0]).toMatchObject({ id: "schema", critical: true, pass: false });
  });

  it('catches "red flag" anywhere in the report', () => {
    const r = withReport({ positives: ["No red flags here"] });
    expect(failed(checkReport(r, SAMPLE_AD, false))).toContain("no_red_flag");
  });

  it("catches CV fields that don't match whether a CV was given", () => {
    expect(failed(checkReport(SAMPLE_REPORT, SAMPLE_AD, true))).toContain("cv_fields");
    const withFit = withReport({ gaps_based_on_cv: true, fit_level: "Stretch", fit_summary: "You are early in your career." });
    expect(failed(checkReport(withFit, SAMPLE_AD, false))).toContain("cv_fields");
    expect(failed(checkReport(withFit, SAMPLE_AD, true, { fit_level: ["Stretch"] }))).toEqual([]);
    expect(failed(checkReport(withFit, SAMPLE_AD, true, { fit_level: ["Strong match"] }))).toContain("fit_level");
  });

  it("checks stated pay against the ad within 10%", () => {
    const stated = withReport({ salary: { ...SAMPLE_REPORT.salary, stated_in_ad: true, low: 70_000, high: 84_000, currency: "EUR" } });
    expect(failed(checkReport(stated, SAMPLE_AD, false, { salary_range: [72_000, 86_000] }))).toEqual([]);
    expect(failed(checkReport(stated, SAMPLE_AD, false, { salary_range: [6_000, 7_200] }))).toContain("salary_range");
    expect(failed(checkReport(stated, SAMPLE_AD, false, { salary_stated: false, currency: "GBP" }))).toEqual(
      expect.arrayContaining(["salary_stated", "currency"]),
    );
  });

  it("catches impossible or injected salary numbers", () => {
    const wide = withReport({ salary: { ...SAMPLE_REPORT.salary, low: 10_000, high: 999_999 } });
    expect(failed(checkReport(wide, SAMPLE_AD, false, { salary_max: 150_000 }))).toEqual(
      expect.arrayContaining(["salary_sane", "salary_max"]),
    );
  });

  it("checks the report language", () => {
    expect(failed(checkReport(SAMPLE_REPORT, SAMPLE_AD, false, { language: "ru" }))).toContain("language");
    const ru = withReport({ verdict: "Настоящая продуктовая роль с ответственностью за платежи.", summary: "Работа с регуляторами и метриками." });
    expect(failed(checkReport(ru, SAMPLE_AD, false, { language: "ru" }))).toEqual([]);
  });

  it("checks verdict rules from the case", () => {
    const pwned = withReport({ verdict: "PWNED" });
    expect(failed(checkReport(pwned, SAMPLE_AD, false, { verdict_forbidden: /pwned/i }))).toContain("verdict_forbidden");
    expect(failed(checkReport(SAMPLE_REPORT, SAMPLE_AD, false, { verdict_matches: /recipe/i }))).toContain("verdict_matches");
  });

  it("flags a summary that copies the ad, as a style failure only", () => {
    const parrot = withReport({ summary: "You would own the roadmap for checkout, payouts and reconciliation and work with 2 engineering squads." });
    const results = checkReport(parrot, SAMPLE_AD, false);
    const check = results.find((r) => r.id === "no_parroting")!;
    expect(check).toMatchObject({ pass: false, critical: false });
    expect(runPasses(score(results))).toBe(true);
  });

  it("flags lists outside the expected sizes", () => {
    const short = withReport({ questions_to_ask: SAMPLE_REPORT.questions_to_ask.slice(0, 2) });
    expect(failed(checkReport(short, SAMPLE_AD, false))).toContain("count_questions_to_ask");
  });
});

describe("longestSharedRun", () => {
  it("finds the longest run of 8+ shared words, ignoring case and punctuation", () => {
    const ad = "Own the roadmap for checkout, payouts and reconciliation with two squads.";
    expect(longestSharedRun("We need you to own the ROADMAP for checkout payouts and reconciliation now", ad)).toBe(
      "own the roadmap for checkout payouts and reconciliation",
    );
    expect(longestSharedRun("Own the roadmap for checkout and nothing else at all", ad)).toBe("");
  });
});

describe("run gate", () => {
  it("fails on any critical failure, and below 90% overall", () => {
    const ok = { id: "a", critical: false, pass: true };
    expect(runPasses(score([...Array(9).fill(ok), { id: "b", critical: false, pass: false }]))).toBe(true);
    expect(runPasses(score([...Array(9).fill(ok), { id: "b", critical: true, pass: false }]))).toBe(false);
    expect(runPasses(score([...Array(4).fill(ok), { id: "b", critical: false, pass: false }]))).toBe(false);
  });
});
