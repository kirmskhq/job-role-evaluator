import {
  Briefcase,
  Building2,
  Eye,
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
  const meta = [report.seniority, report.work_mode !== "Unknown" ? report.work_mode : null, report.employment_type].filter(
    Boolean,
  ) as string[];
  const topQuestion = report.questions_to_ask[0];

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
        <p className="mt-3 max-w-3xl text-lg font-medium leading-snug text-foreground text-pretty">{report.verdict}</p>
        <p className="mt-2 max-w-3xl text-[15px] leading-relaxed text-foreground text-pretty">{report.summary}</p>
        {report.company_stage && (
          <p className="mt-3 flex items-center gap-1.5 text-sm text-foreground">
            <Building2 className="size-4 text-brand" /> {report.company_stage}
          </p>
        )}

        <div className="mt-5 grid gap-3 border-t border-border/60 pt-5 md:grid-cols-3">
          <div className="rounded-xl bg-muted/40 p-4">
            <div className="mb-2 flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-muted-foreground">
              <Sparkles className="size-3.5 text-brand" /> What looks good
            </div>
            {report.positives.length ? (
              <ul className="space-y-1.5 text-sm text-foreground">
                {report.positives.map((p) => (
                  <li key={p} className="flex gap-2">
                    <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-emerald-600" />
                    <span>{p}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-foreground">Nothing stands out yet. Worth asking about.</p>
            )}
          </div>

          <div className="rounded-xl bg-muted/40 p-4">
            <div className="mb-2 flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-muted-foreground">
              <Wallet className="size-3.5 text-brand" /> Salary at a glance
            </div>
            <div className="text-xl font-semibold tabular-nums">
              {formatMoney(salary.low, salary.currency)} – {formatMoney(salary.high, salary.currency)}
            </div>
            <div className="text-xs text-muted-foreground">per year, gross</div>
            <div className="mt-1.5 text-sm tabular-nums text-foreground">
              {formatMoney(salary.low / 12, salary.currency)} – {formatMoney(salary.high / 12, salary.currency)}{" "}
              <span className="text-xs text-muted-foreground">per month</span>
            </div>
            <div className="mt-2 text-xs text-muted-foreground">
              {salary.stated_in_ad ? "Stated in the job ad" : `${confidenceLabel[salary.confidence]}, not in the job ad`}
            </div>
          </div>

          {report.gaps_based_on_cv && report.fit_summary ? (
            <div className="rounded-xl bg-brand-soft p-4">
              <div className="mb-2 flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-brand">
                <Target className="size-3.5" /> Your fit
              </div>
              {report.fit_level && (
                <Badge className="mb-2 rounded-full bg-brand text-white">{report.fit_level}</Badge>
              )}
              <p className="text-sm leading-relaxed text-foreground">{report.fit_summary}</p>
            </div>
          ) : topQuestion ? (
            <div className="rounded-xl bg-muted/40 p-4">
              <div className="mb-2 flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                <MessageCircleQuestion className="size-3.5 text-brand" /> First thing to ask
              </div>
              <p className="text-sm font-medium leading-snug text-foreground">{topQuestion.question}</p>
              <p className="mt-1 text-xs text-muted-foreground">Add your CV to see how well you fit.</p>
            </div>
          ) : null}
        </div>
      </section>

      <Section icon={<Eye className="size-4" />} title="Reading between the lines" className="md:col-span-3">
        <ul className="space-y-3">
          {report.reading_between_the_lines.map((r) => (
            <li key={r.signal} className="text-sm">
              <div className="font-medium text-foreground">&ldquo;{r.signal.replace(/^["“'«]+|["”'»]+$/g, "")}&rdquo;</div>
              <div className="leading-relaxed text-foreground">{r.meaning}</div>
            </li>
          ))}
        </ul>
      </Section>

      <Section icon={<Wallet className="size-4" />} title="Salary vs the market" className="md:col-span-3">
        <p className="text-[15px] font-medium leading-snug text-foreground">{salary.market_note}</p>
        <p className="mt-2 text-sm leading-relaxed text-foreground">{salary.basis}</p>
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
      </Section>

      <Section icon={<CheckCircle2 className="size-4" />} title="What will really be checked" className="md:col-span-3">
        <div className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground/80">Must have</div>
        <Bullets items={report.must_haves} />
        {report.nice_to_haves.length > 0 && (
          <>
            <div className="mb-2 mt-4 text-xs font-medium uppercase tracking-wide text-muted-foreground/80">
              Listed, but probably flexible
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
        {report.gaps_based_on_cv ? null : (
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
        className="md:col-span-6"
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

    </div>
  );
}

export function reportToMarkdown(r: Report): string {
  const lines = [
    `# ${r.role_title}`,
    [r.company, r.location, r.seniority].filter(Boolean).join(" · "),
    "",
    `**${r.verdict}**`,
    "",
    r.summary,
    ...(r.company_stage ? ["", `Company: ${r.company_stage}`] : []),
    "",
    ...(r.fit_level ? [`**Your fit:** ${r.fit_level}. ${r.fit_summary ?? ""}`, ""] : []),
    "## What looks good",
    ...r.positives.map((x) => `- ${x}`),
    "",
    "## Reading between the lines",
    ...r.reading_between_the_lines.map((x) => `- "${x.signal}": ${x.meaning}`),
    "",
    "## Salary",
    `${formatMoney(r.salary.low, r.salary.currency)} – ${formatMoney(r.salary.high, r.salary.currency)} per year gross (${formatMoney(r.salary.low / 12, r.salary.currency)} – ${formatMoney(r.salary.high / 12, r.salary.currency)} per month) (${r.salary.stated_in_ad ? "stated in the job ad" : "estimate"}). ${r.salary.market_note} ${r.salary.basis}`,
    "",
    "## Must have",
    ...r.must_haves.map((x) => `- ${x}`),
    "",
    "## Nice to have",
    ...r.nice_to_haves.map((x) => `- ${x}`),
    "",
    r.gaps_based_on_cv ? "## Your gaps for this role" : "## Where applicants often fall short",
    ...r.likely_gaps.map((g) => `- **${g.requirement}**: ${g.tip}`),
    "",
    "## Questions to ask",
    ...r.questions_to_ask.map((q, i) => `${i + 1}. ${q.question}`),
  ];
  return lines.join("\n");
}
