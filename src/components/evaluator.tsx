"use client";

import { ArrowRight, Check, ChevronDown, Copy, FileText, Link2, Loader2, Lock, RotateCcw, Sparkles, Upload, UserRound } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { ReportView, reportToMarkdown } from "@/components/report-view";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { Turnstile, TURNSTILE_SITE_KEY, type TurnstileHandle } from "@/components/turnstile";
import { SAMPLE_AD } from "@/lib/sample";
import type { Report } from "@/lib/schema";

type Mode = "text" | "url";
const STEPS = ["Reading the job ad", "Separating must-haves from wishes", "Estimating the salary", "Writing your questions"];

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
  const [cv, setCv] = useState("");
  const [cvOpen, setCvOpen] = useState(false);
  const [cvDrag, setCvDrag] = useState(false);
  const [cvReading, setCvReading] = useState(false);
  const [cvError, setCvError] = useState<string | null>(null);
  const [cvFileName, setCvFileName] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  async function onCvFile(file: File) {
    setCvError(null);
    setCvReading(true);
    try {
      const { readCvFile } = await import("@/lib/cv-file");
      setCv(await readCvFile(file));
      setCvFileName(file.name);
    } catch (e) {
      setCvError(e instanceof Error ? e.message : "We couldn't read that file. Paste the text instead.");
    } finally {
      setCvReading(false);
    }
  }
  const [token, setToken] = useState<string | null>(null);
  const turnstile = useRef<TurnstileHandle>(null);
  const resultRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!loading) return;
    setStep(0);
    const id = setInterval(() => setStep((s) => Math.min(s + 1, STEPS.length - 1)), 3500);
    return () => clearInterval(id);
  }, [loading]);

  const hasInput = mode === "text" ? text.trim().length > 0 : url.trim().length > 0;
  const canSubmit = hasInput;
  const [waitingForCheck, setWaitingForCheck] = useState(false);

  // If the person pressed Evaluate before the human check finished, send as soon as it does.
  useEffect(() => {
    if (waitingForCheck && token) {
      setWaitingForCheck(false);
      void submit();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [waitingForCheck, token]);

  function onEvaluate() {
    if (TURNSTILE_SITE_KEY && !token) {
      setError(null);
      setWaitingForCheck(true);
      return;
    }
    void submit();
  }

  async function submit() {
    setLoading(true);
    setError(null);
    setReport(null);
    try {
      const res = await fetch("/api/evaluate", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ ...(mode === "text" ? { text } : { url }), cv: cv.trim() || undefined, token: token ?? undefined }),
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
      turnstile.current?.reset(); // tokens are single-use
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
        <div className="flex flex-wrap items-center gap-2 p-1">
        <div className="flex gap-1" role="tablist" aria-label="Input type">
          {(
            [
              ["text", "Paste the job ad", FileText],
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
          {mode === "text" && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setText(SAMPLE_AD)}
              className="ml-auto h-8 rounded-lg px-3"
            >
              <Sparkles className="size-3.5 text-brand" /> Try an example
            </Button>
          )}
        </div>

        <div className="px-1 pb-1">
          {mode === "text" ? (
            <Textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Paste the full job description here…"
              className="min-h-44 max-h-96 overflow-y-auto resize-y border-0 bg-transparent px-3 text-[15px] shadow-none focus-visible:ring-0"
            />
          ) : (
            <div className="px-2 py-3">
              <Input
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && canSubmit && !loading && onEvaluate()}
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

        <div className="mx-1 mb-2 rounded-xl border border-dashed border-border bg-muted/30">
          <button
            type="button"
            onClick={() => setCvOpen((o) => !o)}
            aria-expanded={cvOpen}
            className="flex w-full items-center justify-between gap-2 px-3 py-2.5 text-left text-sm"
          >
            <span className="flex items-center gap-2 font-medium">
              <UserRound className="size-4 text-brand" />
              {cv.trim() ? "Your CV is added" : "Add your CV for a personal gap check"}
              {!cv.trim() && (
                <span className="hidden items-center gap-1 rounded-md border border-border bg-card px-1.5 py-0.5 text-xs font-normal text-foreground sm:inline-flex">
                  <Upload className="size-3 text-brand" /> PDF, Word or paste
                </span>
              )}
              <span className="hidden font-normal text-muted-foreground sm:inline">(optional)</span>
            </span>
            <ChevronDown className={`size-4 text-muted-foreground transition-transform ${cvOpen ? "rotate-180" : ""}`} />
          </button>
          {cvOpen && (
            <div className="px-3 pb-3">
              <input
                ref={fileInput}
                type="file"
                accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  e.target.value = "";
                  if (f) void onCvFile(f);
                }}
              />
              <button
                type="button"
                disabled={cvReading}
                onClick={() => fileInput.current?.click()}
                onDragOver={(e) => {
                  e.preventDefault();
                  setCvDrag(true);
                }}
                onDragLeave={() => setCvDrag(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setCvDrag(false);
                  const f = e.dataTransfer.files?.[0];
                  if (f) void onCvFile(f);
                }}
                className={`mb-2 flex w-full flex-col items-center justify-center gap-1 rounded-lg border-2 border-dashed px-3 py-4 text-center transition-colors ${
                  cvDrag ? "border-brand bg-brand-soft" : "border-brand/40 bg-card hover:border-brand hover:bg-brand-soft/60"
                }`}
              >
                <span className="flex items-center gap-2 text-sm font-medium text-foreground">
                  {cvReading ? <Loader2 className="size-4 animate-spin text-brand" /> : <Upload className="size-4 text-brand" />}
                  {cvReading ? "Reading file…" : cvFileName ? `Loaded from ${cvFileName}` : "Upload your CV (PDF or Word)"}
                </span>
                <span className="text-xs text-muted-foreground">
                  {cvFileName ? "Click to choose another file. You can edit the text below." : "Click or drop a file here, up to 2 MB"}
                </span>
              </button>
              <p className="mb-2 text-center text-xs text-muted-foreground">or paste it below</p>
              {cvError && <p className="mb-2 text-xs text-amber-700">{cvError}</p>}
              <Textarea
                value={cv}
                onChange={(e) => setCv(e.target.value.slice(0, 15_000))}
                placeholder="Paste your CV or a summary of your experience…"
                className="max-h-72 min-h-32 overflow-y-auto bg-card text-sm"
              />
              <p className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground">
                <Lock className="size-3" /> Files are read on your device. Only the text is used, for this report only.
                Nothing is saved.
              </p>
            </div>
          )}
        </div>

        <div className="flex justify-center px-3 has-[iframe]:pb-3">
          <Turnstile ref={turnstile} onToken={setToken} />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/60 px-3 pb-1 pt-3">
          <div className="ml-auto flex items-center gap-3">
          {!hasInput && !loading && (
            <span className="hidden text-xs text-muted-foreground sm:inline">
              {mode === "text" ? "Paste a job ad or try the example" : "Paste a link to start"}
            </span>
          )}
          {waitingForCheck && (
            <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <Loader2 className="size-3 animate-spin" /> Quick human check…
            </span>
          )}
          <Button
            onClick={onEvaluate}
            disabled={!canSubmit || loading || waitingForCheck}
            className="h-10 rounded-xl bg-brand px-5 text-white hover:bg-brand/90"
          >
            {loading ? <Loader2 className="size-4 animate-spin" /> : null}
            {loading ? "Evaluating…" : "Evaluate role"}
            {!loading && <ArrowRight className="size-4" />}
          </Button>
          </div>
        </div>
      </div>

      <p className="-mt-5 px-1 text-center text-xs text-muted-foreground">
        We don&apos;t store your job ad or CV. We keep anonymous stats (like role type, region and salary band) to improve the
        tool.{" "}
        <a href="/privacy" className="underline underline-offset-4 hover:text-foreground">
          Privacy
        </a>
      </p>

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
                  <RotateCcw /> New job ad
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
