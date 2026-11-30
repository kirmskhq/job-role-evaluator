# Job Role Evaluator

Paste a job ad (or a link to one) and get a clear, one-screen read that tells you what the ad doesn't say outright:

- **Verdict and summary**: what the role really is, who it suits, and the likely company stage
- **Reading between the lines**: phrases from the job ad and what they most likely mean in practice
- **What will really be checked**, and what's listed but probably flexible
- **Gaps**, with a tip for each: measured against your CV if you paste one (optional), otherwise what applicants commonly lack
- **Salary**: yearly and monthly gross range, from the job ad or estimated, and how it compares with the market
- **Questions to ask the employer**: anything vague or worrying, turned into friendly, professional questions

Visitors enter nothing but the job ad. The AI call runs on the server with the owner's API key.

![Screenshot](docs/screenshot.png)

## Why this exists

Job ads are written to attract, not to inform. Job seekers skim dozens a week and still miss the essentials: the real scope, what the team actually expects, and whether the pay is fair. This tool gives that read in seconds.

**What makes it different**

- **Versus pasting into a chatbot:** no prompt to write and no back-and-forth. You get the same structured, one-screen report every time, focused on interpretation rather than a rewording of the job ad.
- **Versus CV keyword scanners (ATS matchers):** it isn't about tuning your CV to pass a filter. It's about understanding the role before you invest time in applying.
- **Versus salary sites:** it works on any job ad, including niche roles, small companies and non-English ads, and gives an instant salary estimate with a market comparison. The estimate is an AI judgement from the title, level and location, not survey data, and the report says so.
- **Candidate-friendly by design:** concerns are framed as polite questions to ask the employer, so you can raise them in an interview without sounding hostile.
- **Private by default:** no sign-up, nothing pasted is stored, and CV-based reports are never saved.

## Stack

Next.js (App Router) · TypeScript · Tailwind CSS · shadcn/ui · LLM (any OpenAI-compatible API, or the Claude API) · Cloudflare Turnstile · Upstash Redis · Vercel

## How it works

1. `src/app/api/evaluate/route.ts` takes `{ text }` or `{ url }`.
2. Links are fetched server-side (`src/lib/fetch-ad.ts`). Private network addresses are blocked, and a schema.org `JobPosting` block is used when the page has one.
3. The ad (and CV, if given) goes to the model wrapped in tags and is treated as data, not instructions (`src/lib/llm.ts`). The reply is validated against a Zod schema (`src/lib/schema.ts`); on an OpenAI-compatible provider a malformed reply gets one repair round.
4. Reports for the same job ad (without a CV) are cached for 7 days under a hash of the ad text (`src/lib/cache.ts`), so repeats cost nothing and don't count against limits. CV-based reports are never cached.
5. Nothing the user pastes is stored. After each report, only coarse anonymous fields (role family, seniority, industry, job region/country/work mode, salary band, visitor country code, CV yes/no, input type, date) are saved for research (`src/lib/stats.ts`), viewable at `/stats?key=STATS_KEY`.
6. Plain-English [Terms](src/app/terms/page.tsx) and [Privacy](src/app/privacy/page.tsx) pages explain this to users.

Without an API key the app returns a built-in sample report, so you can run the UI locally with no setup.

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
cp .env.example .env.local   # optional: add ANTHROPIC_API_KEY
npm run dev
```

## Deploy on Vercel

1. Import this repo at [vercel.com/new](https://vercel.com/new).
2. Add `LLM_API_KEY` (your LLM provider's key; see `.env.example` to choose the provider and model) and a random `STATS_KEY`.
3. In the project's **Storage** tab, add **Upstash for Redis** (free tier). It sets the Redis variables for you.
4. Create a free Turnstile widget in Cloudflare for your Vercel domain, and add its two keys.
5. Redeploy.

## Roadmap

- Report-quality evals in CI
- CV file upload (PDF/DOCX)
