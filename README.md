# Job Role Evaluator

[![CI](https://github.com/kirmskhq/job-role-evaluator/actions/workflows/ci.yml/badge.svg)](https://github.com/kirmskhq/job-role-evaluator/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

**[Try it live: job-role-evaluator.vercel.app](https://job-role-evaluator.vercel.app)**. Free, no sign-up.

Paste a job ad (or a link to one) and get a clear, one-screen read that tells you what the ad doesn't say outright:

- **Verdict and summary**: what the role really is, who it suits, and the likely company stage
- **Reading between the lines**: phrases from the job ad and what they most likely mean in practice
- **What will really be checked**, and what's listed but probably flexible
- **Gaps**, with a tip for each: measured against your CV if you add one (paste it, or upload a PDF/Word file), otherwise what applicants commonly lack
- **Salary**: yearly and monthly gross range, from the job ad or estimated, and how it compares with the market
- **Questions to ask the employer**: anything vague or worrying, turned into friendly, professional questions

Visitors enter nothing but the job ad. The AI call runs on the server with the owner's API key.

![Screenshot](docs/screenshot.png)

## Product thinking

### Problem
Job ads are written to sell, not to inform. Candidates skim dozens a week and still miss what matters: the real scope, the unwritten expectations, and whether the pay is competitive. Getting that read today means experience, insider contacts, or an hour of research per role.

### Who it's for
Active job seekers screening many roles a week, career switchers who can't yet decode a new field's jargon, and anyone preparing for a first interview who wants sharp questions to ask.

### Alternatives, and where they fall short
| Option | Gap |
|---|---|
| General-purpose chatbot | Needs a good prompt every time; output varies and tends to paraphrase the ad |
| ATS / CV keyword matchers | Optimise your CV for a filter; don't help you judge the role |
| Salary databases | Thin coverage for niche roles, small companies and non-English markets |

### Key decisions
- **Zero-friction input.** Paste text or a link, nothing else. No sign-up, no prompt. Time to value is one click.
- **Interpret, don't summarise.** The model is told the reader has already seen the ad; every section must add something the ad doesn't say. Sections that only restated the ad were cut.
- **Structured output.** A fixed schema means a consistent, scannable report and makes quality testable.
- **Candidate-safe framing.** Concerns become polite interview questions, never "red flags", so users can act on them.
- **Honest about uncertainty.** Salary is labelled as stated or estimated, with a confidence level and a market comparison.
- **Privacy by design.** Nothing pasted is stored; CV-based reports are never cached; analytics are anonymous, coarse fields only.
- **Cost guardrails for a free product.** Bot check, per-visitor and global daily caps, and a 7-day cache for repeat ads keep spend predictable.

### Measuring success
Reports per day and repeat-ad cache hits (demand), share of reports with a CV (depth of engagement), and the role, region and salary-band mix (who it's actually serving). All of it comes from the anonymous stats page and cookieless page analytics.

### What's next
- Grow the eval set from real (anonymised) job ads, and compare models on it before switching
- Localised UI labels for non-English reports

## Stack

Next.js (App Router) · TypeScript · Tailwind CSS · shadcn/ui · LLM (any OpenAI-compatible API, or the Claude API) · Cloudflare Turnstile · Upstash Redis · Vercel · Vitest

## How it works

1. `src/app/api/evaluate/route.ts` takes `{ text }` or `{ url }`.
2. Links are fetched server-side (`src/lib/fetch-ad.ts`). Private network addresses are blocked, and a schema.org `JobPosting` block is used when the page has one.
3. The ad (and CV, if given) goes to the model wrapped in tags and is treated as data, not instructions (`src/lib/llm.ts`). The reply is validated against a Zod schema (`src/lib/schema.ts`); on an OpenAI-compatible provider a malformed reply gets one repair round.
4. Reports for the same job ad (without a CV) are cached for 7 days under a hash of the ad text (`src/lib/cache.ts`), so repeats cost nothing and don't count against limits. CV-based reports are never cached.
5. CV files (PDF via pdf.js, Word via mammoth) are parsed in the browser, capped at 2 MB and 5 pages; only the text is sent. The API rejects bodies over 100 KB and CVs over 20,000 characters before any model call.
6. Nothing the user pastes is stored. After each report, only coarse anonymous fields (role family, seniority, industry, job region/country/work mode, salary band, visitor country code, CV yes/no, input type, date) are saved for research (`src/lib/stats.ts`), viewable at `/stats?key=STATS_KEY`.
7. Plain-English [Terms](src/app/terms/page.tsx) and [Privacy](src/app/privacy/page.tsx) pages explain this to users.

Without an API key the app returns a built-in sample report, so you can run the UI locally with no setup.

## Report quality evals

A prompt or model change can make reports worse without breaking anything visible. The evals catch that.

- **Cases** (`evals/cases.ts`): 12 fixed inputs that each test one promise. They cover stated and missing pay, monthly pay converted to yearly, a Russian ad (the report must be in Russian), remote roles with no location, a strong CV match and a stretch, a hype-heavy sales ad, an ad with instructions aimed at the AI, and a text that isn't a job ad.
- **Checks** (`src/lib/report-checks.ts`): rules applied to every report.
  - *Critical*: valid schema; no "red flag"; sane salary; stated pay used within 10%; right currency, language, work mode and role family; CV fields consistent with whether a CV was given; honest fit level; injected instructions not followed.
  - *Style*: list sizes, a short verdict, and no copying 8+ words from the ad into the verdict or summary.
- **Pass bar**: no critical failures, and at least 90% of all checks passing.

```bash
npm run eval                   # all cases, with the same model settings as the app
npm run eval -- cv-stretch     # one case
```

In GitHub Actions the evals run on demand and on pull requests that touch the prompt, model code, schema or evals (workflow `Report evals`), using the `LLM_API_KEY` repository secret, and post a results table to the run summary. The checks themselves are unit-tested (`npm test`) on every push, with no API key needed.

## Protecting the API key

The key lives only in server environment variables. Every request passes three checks (`src/lib/guard.ts`):

| Layer | What it stops | Setting |
|---|---|---|
| Cloudflare Turnstile | Scripts and bots | `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY` |
| Per-visitor limit | One person hammering the app | `RATE_LIMIT_PER_HOUR` (default 10) |
| Global daily cap | Any runaway bill, even if the others are bypassed | `DAILY_LIMIT` (default 200) |

Counters are kept in Upstash Redis so they hold across all serverless instances. If the store is down, the app refuses requests rather than calling the model. Also set a monthly spend limit in your LLM provider's dashboard as a final backstop.

## Privacy and GDPR

The app is built to collect as little as possible: no accounts, no tracking cookies, no storage of ads or CVs, salted IP hashes that expire within an hour, and anonymous stats only. The [Privacy page](src/app/privacy/page.tsx) lists the providers, purposes, legal bases and retention. Before launch, set `NEXT_PUBLIC_CONTACT_EMAIL` and accept the data processing terms of your LLM provider, Vercel, Upstash and Cloudflare.

*This is a good-faith setup, not legal advice. If the app grows or makes money, have a privacy professional review it.*

## Run locally

```bash
npm install
cp .env.example .env.local   # optional: add LLM_API_KEY (or ANTHROPIC_API_KEY)
npm run dev
```

Without a key you get the built-in sample report. Checks (run in CI on every push and pull request):

```bash
npm run lint && npm run typecheck && npm test && npm run build
```

## Deploy on Vercel

1. Import this repo at [vercel.com/new](https://vercel.com/new).
2. Add `LLM_API_KEY` (your LLM provider's key; see `.env.example` to choose the provider and model) and a random `STATS_KEY`.
3. In the project's **Storage** tab, add **Upstash for Redis** (free tier). It sets the Redis variables for you.
4. Create a free Turnstile widget in Cloudflare for your Vercel domain, and add its two keys.
5. Redeploy.

## License

[MIT](LICENSE)
