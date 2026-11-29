"use client";

import { ArrowRight, Check, Copy, FileText, Link2, Loader2, RotateCcw } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { ReportView, reportToMarkdown } from "@/components/report-view";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { SAMPLE_AD } from "@/lib/sample";
import type { Report } from "@/lib/schema";

type Mode = "text" | "url";
const STEPS = ["Reading the ad", "Separating must-haves from wishes", "Estimating the salary", "Writing your questions"];

export function Evaluator() {
  const [mode, setMode] = useState<Mode>("text");
  const [text, setText] = useState("");
  const [url, setUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [report, setReport] = useState<Report | null>(null);
  const [demo, setDemo] = useState(false);
  const [copied, setCopied] = useState(false);
  const resultRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!loading) return;
    setStep(0);
    const id = setInterval(() => setStep((s) => Math.min(s + 1, STEPS.length - 1)), 3500);
    return () => clearInterval(id);
  }, [loading]);

  const canSubmit = mode === "text" ? text.trim().length > 0 : url.trim().length > 0;

  async function submit() {
    setLoading(true);
    setError(null);
    setReport(null);
    try {
      const res = await fetch("/api/evaluate", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(mode === "text" ? { text } : { url }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Something went wrong. Please try again.");
      setReport(data.report);
      setDemo(Boolean(data.demo));
      requestAnimationFrame(() => resultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function copy() {
    if (!report) return;
    await navigator.clipboard.writeText(reportToMarkdown(report));
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  function reset() {
    setReport(null);
    setError(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  return (
    <div className="space-y-8">
      <div className="rounded-2xl border border-border/70 bg-card p-2 shadow-sm">
        <div className="flex gap-1 p-1" role="tablist" aria-label="Input type">
          {(
            [
              ["text", "Paste the ad", FileText],
              ["url", "Paste a link", Link2],
            ] as const
          ).map(([m, label, Icon]) => (
            <button
              key={m}
              role="tab"
              aria-selected={mode === m}
              onClick={() => setMode(m)}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
                mode === m ? "bg-muted text-foreground" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Icon className="size-4" /> {label}
            </button>
          ))}
        </div>

        <div className="px-1 pb-1">
          {mode === "text" ? (
            <Textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Paste the full job description here…"
              className="min-h-44 resize-y border-0 bg-transparent px-3 text-[15px] shadow-none focus-visible:ring-0"
            />
          ) : (
            <div className="px-2 py-3">
              <Input
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && canSubmit && !loading && submit()}
                placeholder="https://company.com/careers/product-manager"
                inputMode="url"
                className="h-11 text-[15px]"
              />
              <p className="mt-2 text-xs text-muted-foreground">
                Works with most company career pages. If a site needs a login (like LinkedIn), paste the text instead.
              </p>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/60 px-3 pb-1 pt-3">
          {mode === "text" ? (
            <button
              onClick={() => setText(SAMPLE_AD)}
              className="text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
            >
              Try an example
            </button>
          ) : (
            <span />
          )}
          <Button
            onClick={submit}
            disabled={!canSubmit || loading}
            className="h-10 rounded-xl bg-brand px-5 text-white hover:bg-brand/90"
          >
            {loading ? <Loader2 className="size-4 animate-spin" /> : null}
            {loading ? "Evaluating…" : "Evaluate role"}
            {!loading && <ArrowRight className="size-4" />}
          </Button>
        </div>
      </div>

      {error && (
        <div role="alert" className="rounded-xl border border-amber-300/70 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          {error}
        </div>
      )}

      <div ref={resultRef} className="scroll-mt-6">
        {loading && (
          <div className="space-y-4" aria-live="polite">
            <p className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="size-4 animate-spin" /> {STEPS[step]}…
            </p>
            <div className="grid gap-4 md:grid-cols-6">
              <Skeleton className="h-36 rounded-2xl md:col-span-6" />
              <Skeleton className="h-48 rounded-2xl md:col-span-3" />
              <Skeleton className="h-48 rounded-2xl md:col-span-3" />
            </div>
          </div>
        )}

        {report && !loading && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-medium text-muted-foreground">
                Your report{demo && <span className="ml-2 rounded-full bg-muted px-2 py-0.5 text-xs">demo data</span>}
              </h2>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={copy} className="rounded-lg">
                  {copied ? <Check /> : <Copy />} {copied ? "Copied" : "Copy as text"}
                </Button>
                <Button variant="ghost" size="sm" onClick={reset} className="rounded-lg">
                  <RotateCcw /> New ad
                </Button>
              </div>
            </div>
            <ReportView report={report} />
          </div>
        )}
      </div>
    </div>
  );
}
