import { z } from "zod";

export const ReportSchema = z.object({
  role_title: z.string().describe("The job title, cleaned up (no codes or emojis)."),
  company: z.string().nullable().describe("Employer name if stated, else null."),
  location: z.string().nullable().describe("City/country and remote/hybrid/on-site if stated, else null."),
  seniority: z.string().describe("e.g. Junior, Mid, Senior, Lead, Head of. Infer from scope if not stated."),
  role_family: z
    .string()
    .describe(
      "One broad family: Engineering, Product, Design, Data, Marketing, Sales, Customer Success, Operations, Finance, HR, Legal, Management, Healthcare, Education, Other.",
    ),
  industry: z.string().nullable().describe("Employer's industry in 1-3 words (e.g. Fintech, Retail, Healthcare), or null."),
  country: z.string().nullable().describe("Country of the job in English, or null if unknown or fully remote."),
  region: z
    .string()
    .describe(
      "World region of the job: Europe, North America, Latin America, Middle East & Africa, CIS, South Asia, East & Southeast Asia, Oceania, Global/Remote, or Unknown.",
    ),
  work_mode: z.string().describe("One of: Remote, Hybrid, On-site, Unknown."),
  employment_type: z.string().nullable().describe("Full-time, contract, part-time, etc. Null if unclear."),
  verdict: z
    .string()
    .describe("One honest sentence (max ~20 words): what kind of job this really is and who it suits. Not a restatement of the title."),
  summary: z
    .string()
    .describe(
      "2-3 sentences of interpretation the reader can't get by skimming the ad: real scope, pressure points, what success likely means. Never paraphrase the ad's own wording.",
    ),
  company_stage: z
    .string()
    .nullable()
    .describe("Best inference of company stage/size and team setup, e.g. 'Growth-stage startup, small product team'. Null if no signals."),
  reading_between_the_lines: z
    .array(
      z.object({
        signal: z.string().describe("A short quote or paraphrase from the ad (max ~8 words)."),
        meaning: z.string().describe("What it most likely means in practice, one sentence. Neutral, not cynical."),
      }),
    )
    .describe("3-5 items: implied workload, hidden expectations, scope, culture or stage signals that aren't spelled out."),
  must_haves: z
    .array(z.string())
    .describe("Up to 5 requirements that will actually filter candidates (often fewer than the ad lists), short phrases."),
  nice_to_haves: z.array(z.string()).describe("Up to 4 items that are listed but probably negotiable, short phrases."),
  gaps_based_on_cv: z.boolean().describe("True only if a CV was provided and the gaps compare it to the ad."),
  fit_summary: z
    .string()
    .nullable()
    .describe("If a CV was provided: 1-2 sentences on how well it matches the role. Otherwise null."),
  fit_level: z
    .enum(["Strong match", "Partial match", "Stretch"])
    .nullable()
    .describe("If a CV was provided: how well it matches the must-haves. Otherwise null."),
  likely_gaps: z
    .array(
      z.object({
        requirement: z.string().describe("A requirement the candidate (if CV given) or most applicants won't fully meet."),
        tip: z.string().describe("One sentence on how to address or frame it."),
      }),
    )
    .describe("2-4 items."),
  salary: z.object({
    stated_in_ad: z.boolean(),
    low: z.number().describe("Lower end of the yearly gross range, whole currency units."),
    high: z.number().describe("Upper end of the yearly gross range, whole currency units."),
    currency: z.string().describe("ISO 4217 code, e.g. USD, EUR, GBP."),
    confidence: z.enum(["low", "medium", "high"]),
    basis: z.string().describe("One sentence: what the estimate is based on (stated range, title, level, location)."),
    market_note: z
      .string()
      .describe("One sentence placing this pay against the typical market for the role and location (below / around / above), with the reason."),
  }),
  questions_to_ask: z
    .array(
      z.object({
        question: z.string().describe("A friendly, professional question a candidate can ask the employer."),
        why: z.string().describe("One short sentence on what it helps clarify."),
      }),
    )
    .describe("4-6 items. Turn any unclear or worrying point in the ad into a neutral, curious question."),
  positives: z.array(z.string()).describe("1-3 genuine strengths of the offer, if any."),
});

export type Report = z.infer<typeof ReportSchema>;
