import Link from "next/link";
import { Evaluator } from "@/components/evaluator";

export default function Home() {
  return (
    <div className="min-h-dvh bg-background">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-80 bg-gradient-to-b from-brand-soft to-transparent" />
      <header className="relative mx-auto flex max-w-5xl items-center justify-between px-4 py-5 sm:px-6">
        <div className="flex items-center gap-2 font-semibold tracking-tight">
          <span className="flex size-7 items-center justify-center rounded-lg bg-brand text-sm text-white">J</span>
          Job Role Evaluator
        </div>
        <a
          href="https://github.com/kirmskhq/job-role-evaluator"
          className="text-sm text-muted-foreground hover:text-foreground"
        >
          GitHub
        </a>
      </header>

      <main className="relative mx-auto max-w-5xl px-4 pb-20 pt-6 sm:px-6 sm:pt-12">
        <div className="mx-auto mb-8 max-w-2xl text-center">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-brand/20 bg-brand-soft px-3 py-1 text-sm font-medium text-brand">
            <span className="size-1.5 rounded-full bg-brand" />
            Free during early access
          </div>
          <h1 className="text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
            See what a job ad really means
          </h1>
          <div className="mx-auto mt-5 max-w-xl space-y-2 text-left text-lg text-foreground text-pretty">
            <p className="flex gap-2.5">
              <span aria-hidden>⚡</span>
              <span>A fast breakdown of the job profile, plus insight into the likely salary range.</span>
            </p>
            <p className="flex gap-2.5">
              <span aria-hidden>🔍</span>
              <span>See the real role, key requirements, likely gaps and smart questions to ask the employer, all on one screen.</span>
            </p>
          </div>
        </div>
        <div className="mx-auto max-w-3xl [&:has(section)]:max-w-5xl">
          <Evaluator />
        </div>
      </main>

      <footer className="relative mx-auto max-w-5xl px-4 pb-10 text-center text-xs text-muted-foreground sm:px-6">
        <p>AI-generated guidance. Salary figures are estimates, so check them before you negotiate.</p>
        <p className="mt-2 space-x-4">
          <Link href="/terms" className="hover:text-foreground">Terms</Link>
          <Link href="/privacy" className="hover:text-foreground">Privacy</Link>
          <a href="https://github.com/kirmskhq/job-role-evaluator" className="hover:text-foreground">GitHub</a>
        </p>
      </footer>
    </div>
  );
}
