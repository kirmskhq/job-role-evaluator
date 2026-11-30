import {
  Briefcase,
  CheckCircle2,
  CircleDot,
  Lightbulb,
  MapPin,
  MessageCircleQuestion,
  Sparkles,
  Target,
  Wallet,
} from "lucide-react";
import type { ReactNode } from "react";
import { Badge } from "@/components/ui/badge";
import type { Report } from "@/lib/schema";

function formatMoney(n: number, currency: string) {
  try {
    return new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 }).format(n) + " " + currency;
  } catch {
    return `${n} ${currency}`;
  }
}

function Section({
  icon,
  title,
  children,
  className = "",
}: {
  icon: ReactNode;
  title: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`rounded-2xl border border-border/70 bg-card p-5 shadow-sm ${className}`}>
      <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold tracking-tight text-foreground">
        <span className="text-brand">{icon}</span>
        {title}
      </h3>
      {children}
    </section>
  );
}

function Bullets({ items }: { items: string[] }) {
  return (
    <ul className="space-y-2 text-sm leading-relaxed text-foreground">
      {items.map((item) => (
        <li key={item} className="flex gap-2">
          <CircleDot className="mt-1 size-3 shrink-0 text-brand/70" />
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}

const confidenceLabel = { low: "Rough estimate", medium: "Estimate", high: "Solid" } as const;

export function ReportView({ report }: { report: Report }) {
  const { salary } = report;
  const meta = [report.seniority, report.employment_type].filter(Boolean) as string[];

  return (
    <div className="grid gap-4 md:grid-cols-6">
      {/* Header */}
      <section className="rounded-2xl border border-border/70 bg-card p-6 shadow-sm md:col-span-6">
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          {report.company && (
            <span className="flex items-center gap-1">
              <Briefcase className="size-3.5" /> {report.company}
            </span>
          )}
          {report.location && (
            <span className="flex items-center gap-1">
              <MapPin className="size-3.5" /> {report.location}
            </span>
          )}
          {meta.map((m) => (
            <Badge key={m} variant="secondary" className="rounded-full">
              {m}
            </Badge>
          ))}
        </div>
        <h2 className="mt-2 text-2xl font-semibold tracking-tight text-balance">{report.role_title}</h2>
        <p className="mt-3 max-w-3xl text-[15px] leading-relaxed text-foreground text-pretty">{report.summary}</p>
      </section>

      <Section icon={<Target className="size-4" />} title="What you'd actually do" className="md:col-span-3">
        <Bullets items={report.day_to_day} />
      </Section>

      <Section icon={<Wallet className="size-4" />} title="Salary range" className="md:col-span-3">
        <div className="text-3xl font-semibold tracking-tight tabular-nums">
          {formatMoney(salary.low, salary.currency)}
          <span className="px-1.5 text-muted-foreground/60">–</span>
          {formatMoney(salary.high, salary.currency)}
        </div>
        <div className="mt-1 text-xs text-muted-foreground">per year, gross</div>
        <div className="mt-2 text-lg font-medium tabular-nums">
          {formatMoney(salary.low / 12, salary.currency)}
          <span className="px-1 text-muted-foreground/60">–</span>
          {formatMoney(salary.high / 12, salary.currency)}
          <span className="ml-1.5 text-xs font-normal text-muted-foreground">per month, gross</span>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <Badge variant={salary.stated_in_ad ? "default" : "outline"} className="rounded-full">
            {salary.stated_in_ad ? "Stated in the job ad" : "Not in the job ad"}
          </Badge>
          {!salary.stated_in_ad && (
            <Badge variant="outline" className="rounded-full">
              {confidenceLabel[salary.confidence]}
            </Badge>
          )}
        </div>
        <p className="mt-3 text-sm leading-relaxed text-foreground">{salary.basis}</p>
      </Section>

      <Section icon={<CheckCircle2 className="size-4" />} title="Key requirements" className="md:col-span-3">
        <div className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground/80">Must have</div>
        <Bullets items={report.must_haves} />
        {report.nice_to_haves.length > 0 && (
          <>
            <div className="mb-2 mt-4 text-xs font-medium uppercase tracking-wide text-muted-foreground/80">
              Nice to have
            </div>
            <div className="flex flex-wrap gap-1.5">
              {report.nice_to_haves.map((n) => (
                <Badge key={n} variant="secondary" className="rounded-full font-normal">
                  {n}
                </Badge>
              ))}
            </div>
          </>
        )}
      </Section>

      <Section
        icon={<Lightbulb className="size-4" />}
        title={report.gaps_based_on_cv ? "Your gaps for this role" : "Where applicants often fall short"}
        className="md:col-span-3"
      >
        {report.gaps_based_on_cv && report.fit_summary ? (
          <p className="mb-3 rounded-lg bg-brand-soft px-3 py-2 text-sm leading-relaxed text-foreground">{report.fit_summary}</p>
        ) : (
          <p className="mb-3 text-xs text-muted-foreground">
            Based on the job ad alone. Add your CV for a personal check.
          </p>
        )}
        <ul className="space-y-3">
          {report.likely_gaps.map((g) => (
            <li key={g.requirement} className="text-sm">
              <div className="font-medium text-foreground">{g.requirement}</div>
              <div className="leading-relaxed text-foreground">{g.tip}</div>
            </li>
          ))}
        </ul>
      </Section>

      <Section
        icon={<MessageCircleQuestion className="size-4" />}
        title="Questions to ask the employer"
        className="md:col-span-4"
      >
        <ol className="space-y-3">
          {report.questions_to_ask.map((q, i) => (
            <li key={q.question} className="flex gap-3 text-sm">
              <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-brand-soft text-xs font-semibold text-brand">
                {i + 1}
              </span>
              <div>
                <div className="font-medium leading-snug text-foreground">{q.question}</div>
                <div className="mt-0.5 leading-relaxed text-foreground">{q.why}</div>
              </div>
            </li>
          ))}
        </ol>
      </Section>

      <Section icon={<Sparkles className="size-4" />} title="What looks good" className="md:col-span-2">
        {report.positives.length ? (
          <Bullets items={report.positives} />
        ) : (
          <p className="text-sm text-foreground">Nothing stands out yet. Worth asking about.</p>
        )}
      </Section>
    </div>
  );
}

export function reportToMarkdown(r: Report): string {
  const lines = [
    `# ${r.role_title}`,
    [r.company, r.location, r.seniority].filter(Boolean).join(" · "),
    "",
    r.summary,
    "",
    "## What you'd actually do",
    ...r.day_to_day.map((x) => `- ${x}`),
    "",
    "## Salary",
    `${formatMoney(r.salary.low, r.salary.currency)} – ${formatMoney(r.salary.high, r.salary.currency)} per year gross (${formatMoney(r.salary.low / 12, r.salary.currency)} – ${formatMoney(r.salary.high / 12, r.salary.currency)} per month) (${r.salary.stated_in_ad ? "stated in the job ad" : "estimate"}). ${r.salary.basis}`,
    "",
    "## Must have",
    ...r.must_haves.map((x) => `- ${x}`),
    "",
    "## Nice to have",
    ...r.nice_to_haves.map((x) => `- ${x}`),
    "",
    r.gaps_based_on_cv ? "## Your gaps for this role" : "## Where applicants often fall short",
    ...(r.fit_summary ? [r.fit_summary, ""] : []),
    ...r.likely_gaps.map((g) => `- **${g.requirement}**: ${g.tip}`),
    "",
    "## Questions to ask",
    ...r.questions_to_ask.map((q, i) => `${i + 1}. ${q.question}`),
  ];
  return lines.join("\n");
}
