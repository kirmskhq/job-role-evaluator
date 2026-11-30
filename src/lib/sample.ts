import type { Report } from "./schema";

export const SAMPLE_AD = `Senior Product Manager – Payments (Hybrid, London)

Northwind Pay is a fast-growing fintech helping 40,000 small businesses get paid faster. We're looking for a Senior PM to own our checkout and payouts experience.

What you'll do
- Own the roadmap for checkout, payouts and reconciliation
- Work with 2 engineering squads, design and data science
- Talk to merchants every week and turn insights into bets
- Define and track success metrics; run A/B tests
- Partner with Compliance on PSD2 / SCA requirements
- Wear many hats in a fast-paced, ever-changing environment

What we're looking for
- 5+ years of product management, ideally in payments or fintech
- Strong SQL and comfort with experimentation
- Experience shipping B2B or B2B2C products
- Excellent stakeholder management
- Bonus: experience with Stripe, Adyen or open banking APIs

We offer a competitive salary, equity, 25 days holiday and a hybrid setup (3 days in the office).`;

export const SAMPLE_REPORT: Report = {
  role_title: "Senior Product Manager, Payments",
  company: "Northwind Pay",
  location: "London, hybrid (3 days in office)",
  seniority: "Senior",
  role_family: "Product",
  industry: "Fintech",
  country: "United Kingdom",
  region: "Europe",
  work_mode: "Hybrid",
  employment_type: "Full-time",
  verdict: "A genuine senior PM role with real ownership of money flows, best for someone who enjoys regulated, detail-heavy products.",
  summary:
    "Checkout and payouts are where revenue and trust are won or lost, so expect close scrutiny from leadership and little room for sloppy launches. Working with Compliance on PSD2 / SCA means part of the job is slow, careful negotiation rather than fast experiments. Success in year one probably looks like measurably higher checkout conversion without new compliance issues.",
  company_stage: "Growth-stage fintech (40,000 customers), likely Series B or C, with two product squads",
  reading_between_the_lines: [
    {
      signal: "Wear many hats, fast-paced",
      meaning: "The team is lean, so expect to cover analytics, support escalations or project management at times.",
    },
    {
      signal: "Partner with Compliance on PSD2 / SCA",
      meaning: "Regulation will shape the roadmap; some quarters will be spent on mandatory work rather than growth bets.",
    },
    {
      signal: "Talk to merchants every week",
      meaning: "Discovery is taken seriously here, which is good, but you will own setting up that rhythm yourself.",
    },
    {
      signal: "Competitive salary, no numbers",
      meaning: "Pay is negotiable; come with a target based on the market range below.",
    },
  ],
  must_haves: [
    "5+ years in product management",
    "Strong SQL and experimentation skills",
    "Shipped B2B or B2B2C products",
    "Stakeholder management across tech and compliance",
  ],
  nice_to_haves: ["Payments or fintech background", "Stripe, Adyen or open banking APIs"],
  gaps_based_on_cv: false,
  fit_summary: null,
  fit_level: null,
  likely_gaps: [
    {
      requirement: "Payments domain experience",
      tip: "Show any work on billing, pricing or regulated flows and how quickly you learned the domain.",
    },
    {
      requirement: "Hands-on SQL",
      tip: "Bring one concrete example of a query or analysis that changed a product decision.",
    },
    {
      requirement: "Regulatory work (PSD2 / SCA)",
      tip: "Mention any time you shipped under legal or security constraints and how you kept momentum.",
    },
  ],
  salary: {
    stated_in_ad: false,
    low: 85000,
    high: 110000,
    currency: "GBP",
    confidence: "medium",
    market_note: "Around the London market for senior fintech PMs; equity could lift total pay above it.",
    basis: "Typical base pay for senior PMs at growth-stage London fintechs; the job ad only says \"competitive\".",
  },
  questions_to_ask: [
    {
      question: "Could you share the salary range for this role, and how equity is structured?",
      why: "The job ad says \"competitive\" without numbers.",
    },
    {
      question: "How do priorities get set between the two squads, and who has the final call?",
      why: "Clarifies how much ownership the role really has.",
    },
    {
      question: "What does \"wearing many hats\" look like in a typical week?",
      why: "Helps you see if the scope goes beyond product work.",
    },
    {
      question: "What would success look like in the first six months?",
      why: "Shows whether expectations are realistic and measurable.",
    },
    {
      question: "How has the team changed over the last year?",
      why: "Gives a sense of stability and growth.",
    },
  ],
  positives: ["Clear product area with real ownership", "Direct, regular contact with customers", "Equity and 25 days holiday"],
};
