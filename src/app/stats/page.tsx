import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LegalPage } from "@/components/legal-page";
import { readStats, STAT_FIELDS } from "@/lib/stats";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Stats · Job Role Evaluator", robots: { index: false, follow: false } };

const LABELS: Record<(typeof STAT_FIELDS)[number], string> = {
  role_family: "Role family",
  seniority: "Seniority",
  industry: "Industry",
  region: "Job region",
  country: "Job country",
  work_mode: "Work mode",
  visitor_country: "Visitor country",
  salary_band: "Salary band",
  cv: "CV added",
  source: "Input",
};

export default async function Stats({ searchParams }: { searchParams: Promise<{ key?: string }> }) {
  const { key } = await searchParams;
  const expected = process.env.STATS_KEY?.trim();
  if (!expected) notFound(); // stats page switched off
  const given = (key ?? "").trim();
  // "+" in a URL is read as a space, so accept either form.
  if (given !== expected && given.replace(/ /g, "+") !== expected) {
    return (
      <LegalPage title="Usage stats" updated="">
        <p>
          {given ? "That key doesn't match." : "Add your key to the address:"} The link should look like{" "}
          <code className="rounded bg-muted px-1.5 py-0.5 text-sm">/stats?key=YOUR_STATS_KEY</code>. If your key has
          symbols such as #, &amp; or %, it&apos;s easiest to change it to letters and numbers only in Vercel, then
          redeploy.
        </p>
      </LegalPage>
    );
  }
  const stats = await readStats();

  return (
    <LegalPage title="Usage stats" updated={new Date().toISOString().slice(0, 16).replace("T", " ") + " UTC"}>
      <p className="text-2xl font-semibold tabular-nums">{stats.total.toLocaleString("en")} reports</p>
      <div className="grid gap-4 sm:grid-cols-2">
        {STAT_FIELDS.map((f) => {
          const rows = stats.counts[f].slice(0, 12);
          const max = rows[0]?.[1] ?? 1;
          return (
            <section key={f} className="rounded-2xl border border-border/70 bg-card p-4 shadow-sm">
              <h2 className="!text-sm">{LABELS[f]}</h2>
              {rows.length === 0 && <p className="text-sm text-muted-foreground">No data yet.</p>}
              <ul className="!space-y-1.5">
                {rows.map(([label, n]) => (
                  <li key={label} className="!ml-0 !list-none text-sm">
                    <div className="flex justify-between gap-2">
                      <span className="truncate">{label}</span>
                      <span className="tabular-nums text-muted-foreground">{n}</span>
                    </div>
                    <div className="mt-0.5 h-1.5 rounded-full bg-muted">
                      <div className="h-1.5 rounded-full bg-brand" style={{ width: `${(n / max) * 100}%` }} />
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>
    </LegalPage>
  );
}
