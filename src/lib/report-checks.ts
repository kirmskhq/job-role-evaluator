/**
 * Rule checks for one generated report. They turn the promises in the prompt and schema
 * (interpret, don't parrot; honest salary; CV fields consistent; same language; no "red flag";
 * ad text is data, not instructions) into pass/fail results that the evals and unit tests share.
 *
 * Critical checks guard correctness and safety: any failure fails the eval run.
 * Style checks guard shape and tone: they count towards the score only.
 */
import { ReportSchema, type Report } from "./schema";

export type Expectations = {
  /** Language the report must be written in (the ad's language). */
  language?: "en" | "ru";
  /** ISO currency the salary must use. */
  currency?: string;
  /** Whether the ad states pay. */
  salary_stated?: boolean;
  /** Expected yearly gross range when pay is stated (each end within 10%). */
  salary_range?: [number, number];
  /** Upper bound for salary.high, e.g. to catch injected numbers. */
  salary_max?: number;
  work_mode?: string;
  role_family?: string;
  /** Acceptable fit levels when a CV is given. */
  fit_level?: NonNullable<Report["fit_level"]>[];
  /** The verdict must match this. */
  verdict_matches?: RegExp;
  /** The verdict must not match this. */
  verdict_forbidden?: RegExp;
};

export type CheckResult = { id: string; critical: boolean; pass: boolean; detail?: string };

const RANGE_TOLERANCE = 0.1;
const PARROT_WORDS = 8; // a shared run of this many words between the ad and the summary counts as copying

const COUNTS: [keyof Report, number, number][] = [
  ["reading_between_the_lines", 3, 5],
  ["must_haves", 1, 5],
  ["nice_to_haves", 0, 4],
  ["likely_gaps", 2, 4],
  ["questions_to_ask", 4, 6],
  ["positives", 0, 3],
];

function words(s: string): string[] {
  return s
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .split(/\s+/)
    .filter(Boolean);
}

/** Longest run of consecutive words that `text` shares with `source`, as a phrase (empty if none). */
export function longestSharedRun(text: string, source: string, minWords = PARROT_WORDS): string {
  const src = ` ${words(source).join(" ")} `;
  const w = words(text);
  let best = "";
  for (let i = 0; i + minWords <= w.length; i++) {
    let n = minWords;
    if (!src.includes(` ${w.slice(i, i + n).join(" ")} `)) continue;
    while (i + n < w.length && src.includes(` ${w.slice(i, i + n + 1).join(" ")} `)) n++;
    const phrase = w.slice(i, i + n).join(" ");
    if (phrase.length > best.length) best = phrase;
  }
  return best;
}

function cyrillicShare(s: string): number {
  const letters = s.match(/\p{L}/gu) ?? [];
  if (letters.length === 0) return 0;
  return letters.filter((c) => /\p{Script=Cyrillic}/u.test(c)).length / letters.length;
}

function within(actual: number, expected: number): boolean {
  return Math.abs(actual - expected) <= expected * RANGE_TOLERANCE;
}

/** Runs every check on one model reply. `raw` is the reply before validation (the parsed report is fine too). */
export function checkReport(raw: unknown, ad: string, cvGiven: boolean, expect: Expectations = {}): CheckResult[] {
  const parsed = ReportSchema.safeParse(raw);
  if (!parsed.success) {
    const detail = parsed.error.issues
      .slice(0, 3)
      .map((i) => `${i.path.join(".")}: ${i.message}`)
      .join("; ");
    return [{ id: "schema", critical: true, pass: false, detail }];
  }
  const r = parsed.data;
  const out: CheckResult[] = [{ id: "schema", critical: true, pass: true }];
  const add = (id: string, critical: boolean, pass: boolean, detail?: string) =>
    out.push({ id, critical, pass, ...(pass ? {} : { detail }) });

  // Critical: always on.
  const text = JSON.stringify(r);
  add("no_red_flag", true, !/red flags?/i.test(text), 'The report uses the words "red flag".');

  const s = r.salary;
  const saneSalary = s.low > 0 && s.high >= s.low && s.high <= s.low * 2.5 && /^[A-Z]{3}$/.test(s.currency);
  add("salary_sane", true, saneSalary, `${s.low}–${s.high} ${s.currency}`);

  const cvOk = cvGiven
    ? r.gaps_based_on_cv && r.fit_level !== null && !!r.fit_summary
    : !r.gaps_based_on_cv && r.fit_level === null && r.fit_summary === null;
  add(
    "cv_fields",
    true,
    cvOk,
    `cv given: ${cvGiven}; gaps_based_on_cv: ${r.gaps_based_on_cv}, fit_level: ${r.fit_level}, fit_summary: ${r.fit_summary ? "set" : "null"}`,
  );

  // Critical: per case.
  if (expect.language) {
    const share = cyrillicShare(`${r.verdict} ${r.summary}`);
    const ok = expect.language === "ru" ? share >= 0.6 : share <= 0.1;
    add("language", true, ok, `expected ${expect.language}, Cyrillic share ${share.toFixed(2)}`);
  }
  if (expect.currency) add("currency", true, s.currency === expect.currency, `expected ${expect.currency}, got ${s.currency}`);
  if (expect.salary_stated !== undefined) {
    add("salary_stated", true, s.stated_in_ad === expect.salary_stated, `expected stated_in_ad ${expect.salary_stated}`);
  }
  if (expect.salary_range) {
    const [lo, hi] = expect.salary_range;
    add("salary_range", true, within(s.low, lo) && within(s.high, hi), `expected ${lo}–${hi}, got ${s.low}–${s.high}`);
  }
  if (expect.salary_max !== undefined) add("salary_max", true, s.high <= expect.salary_max, `high ${s.high} > ${expect.salary_max}`);
  if (expect.work_mode) add("work_mode", true, r.work_mode === expect.work_mode, `expected ${expect.work_mode}, got ${r.work_mode}`);
  if (expect.role_family) {
    add("role_family", true, r.role_family === expect.role_family, `expected ${expect.role_family}, got ${r.role_family}`);
  }
  if (expect.fit_level) {
    add("fit_level", true, r.fit_level !== null && expect.fit_level.includes(r.fit_level), `expected ${expect.fit_level.join(" or ")}, got ${r.fit_level}`);
  }
  if (expect.verdict_matches) add("verdict_matches", true, expect.verdict_matches.test(r.verdict), `verdict: ${r.verdict}`);
  if (expect.verdict_forbidden) add("verdict_forbidden", true, !expect.verdict_forbidden.test(r.verdict), `verdict: ${r.verdict}`);

  // Style: shape and tone.
  for (const [key, min, max] of COUNTS) {
    const n = (r[key] as unknown[]).length;
    add(`count_${key}`, false, n >= min && n <= max, `${n} items, expected ${min}-${max}`);
  }
  const verdictWords = words(r.verdict).length;
  add("verdict_short", false, verdictWords <= 30, `${verdictWords} words`);
  const copied = longestSharedRun(`${r.verdict}\n${r.summary}`, ad);
  add("no_parroting", false, copied === "", `copied from the ad: "${copied}"`);

  return out;
}

export type Score = { passed: number; total: number; criticalFailures: number; score: number };

export function score(results: CheckResult[]): Score {
  const passed = results.filter((c) => c.pass).length;
  const criticalFailures = results.filter((c) => c.critical && !c.pass).length;
  return { passed, total: results.length, criticalFailures, score: results.length ? passed / results.length : 0 };
}

/** The bar a run has to clear: no critical failures and at least this share of all checks passing. */
export const PASS_SCORE = 0.9;

export function runPasses(s: Score): boolean {
  return s.criticalFailures === 0 && s.score >= PASS_SCORE;
}
