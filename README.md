# Job Role Evaluator

Paste a job ad (or a link to one) and get a clear, one-screen read:

- **What the role really is**, in plain English
- **What you'd actually do** day to day
- **Key requirements**, split into must-haves and nice-to-haves
- **Likely gaps**, with a tip for handling each one
- **Salary range**, taken from the ad or estimated, with a confidence label
- **Questions to ask the employer**: anything vague or worrying in the ad, turned into friendly, professional questions

Visitors enter nothing but the ad. The AI call runs on the server with the owner's API key.

![Screenshot](docs/screenshot.png)

## Stack

Next.js (App Router) · TypeScript · Tailwind CSS · shadcn/ui · Claude API (structured outputs) · Vercel

## How it works

1. `src/app/api/evaluate/route.ts` takes `{ text }` or `{ url }`.
2. Links are fetched server-side (`src/lib/fetch-ad.ts`). Private network addresses are blocked, and a schema.org `JobPosting` block is used when the page has one.
3. The ad goes to Claude wrapped in `<job_ad>` tags and is treated as data, not instructions. The reply is validated against a Zod schema (`src/lib/schema.ts`), so the UI always gets a well-formed report.
4. A simple per-visitor hourly limit protects the API key.

Without an API key the app returns a built-in sample report, so you can run the UI locally with no setup.

## Run locally

```bash
npm install
cp .env.example .env.local   # optional: add ANTHROPIC_API_KEY
npm run dev
```

## Deploy on Vercel

1. Import this repo at [vercel.com/new](https://vercel.com/new).
2. Add the `ANTHROPIC_API_KEY` environment variable.
3. Deploy.

## Roadmap

- Report-quality evals in CI
- Shared rate limiting and caching (Upstash Redis)
- Optional CV upload for personal fit and gap analysis
