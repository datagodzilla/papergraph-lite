"use client";

import * as React from "react";

import type { EvidenceSentence } from "@/lib/evidence/sentences";

import { FindingsSummary, ScoreChips, ScoreTable } from "@/components/answer/answer-findings";
import { Button } from "@/components/ui/button";
import { hasWebGpu, type AnswerModel } from "@/lib/answer/model";
import { sharedModel } from "@/lib/answer/shared-model";
import { ANSWER_MODEL_DOWNLOAD_MB, answerEvalHookEnabled, answerMetricsShown } from "@/lib/config";
import { record as recordRun } from "@/lib/diagnostics";
import { answerSummary } from "@/lib/answer/summary";
import { ANSWER_LABEL, ANSWER_LEAD, runAnswer, type AnswerOutcome, type ArticleView } from "@/lib/graph";
import { stepsFor } from "@/lib/run-steps";

/** Fixed visitor-facing text (SPEC-001 §5, SPEC-016). Never built from model output (R14). */
const HELD_BACK: Record<Extract<AnswerOutcome, { status: "held_back" }>["check"], string> = {
  citation: "Answer held back: citation check",
  relevance: "Answer held back: relevance check",
  output: "Answer held back: safety check",
};
const NO_ANSWER = "No answer this time.";
const NOT_ENOUGH = "Not enough evidence in these abstracts to answer.";

type State =
  | { phase: "idle" }
  | { phase: "running"; progress: number | null }
  | { phase: "done"; outcome: AnswerOutcome | "failed" };

const noSubscription = () => () => {};

/**
 * The opt-in answer under the results (R12). Nothing is created or downloaded before the click. A different
 * question or different papers start a fresh panel, which cancels a running answer and drops the old one. The same
 * papers with new citation counts (a new array) do not.
 */
export function AnswerPanel(props: {
  question: string;
  articles: ArticleView[];
  /** Tests pass a fake; the page uses WebLLM (or the scripted model in the browser-test build). */
  createModel?: () => AnswerModel;
  /** The sentences the shown answer quotes (empty when there is none), so their cards can show them (R15). */
  onQuotes?: (sentences: EvidenceSentence[]) => void;
  /** A citation was clicked whose sentence isn't on the page (its card is filtered out): the page reveals it. */
  onCitation?: (sentenceId: string) => void;
}) {
  const papers = props.articles.map((a) => a.record.pmid).join(",");
  return <Panel key={`${props.question}\u0000${papers}`} {...props} />;
}

function Panel({
  question,
  articles,
  createModel = sharedModel,
  onQuotes,
  onCitation,
}: {
  question: string;
  articles: ArticleView[];
  createModel?: () => AnswerModel;
  onQuotes?: (sentences: EvidenceSentence[]) => void;
  onCitation?: (sentenceId: string) => void;
}) {
  const [state, setState] = React.useState<State>({ phase: "idle" });
  // Server and first client render assume WebGPU; the browser's real answer follows without an effect.
  const webGpu = React.useSyncExternalStore(noSubscription, hasWebGpu, () => true);
  const controller = React.useRef<AbortController | null>(null);

  // Leaving the page or starting a fresh panel cancels the run.
  React.useEffect(() => () => controller.current?.abort(), []);

  const write = async () => {
    controller.current?.abort();
    const ctl = new AbortController();
    controller.current = ctl;
    setState({ phase: "running", progress: null });
    onQuotes?.([]);
    const t0 = performance.now();
    // R22: every finished run is saved to diagnostics as step codes and times only (never the question or a claim).
    const save = (steps: { name: string; ms: number; code: string }[]) =>
      recordRun({ at: new Date().toISOString(), steps, resultCount: articles.length });
    try {
      const outcome = await runAnswer(
        { question, articles },
        { model: createModel(), onProgress: (f) => !ctl.signal.aborted && setState({ phase: "running", progress: f }) },
        ctl.signal,
      );
      if (ctl.signal.aborted) return;
      save(stepsFor(outcome));
      setState({ phase: "done", outcome });
      onQuotes?.(outcome.status === "answered" ? outcome.claims.flatMap((c) => c.citations) : []);
    } catch {
      if (ctl.signal.aborted) return; // the visitor cancelled (a new search or leaving); any other failure is shown
      save([{ name: "answer", ms: performance.now() - t0, code: "error" }]);
      setState({ phase: "done", outcome: "failed" });
    }
  };

  const running = state.phase === "running";
  return (
    <section
      aria-label="Short answer"
      // SPEC-036 D10: dark in both themes. The .dark class scopes the dark tokens to the panel.
      className="dark flex min-w-0 flex-col gap-3.5 rounded-2xl border border-answer-border bg-answer p-5 text-sm text-foreground"
      data-answer-eval-hook={answerEvalHookEnabled() ? "1" : undefined}
    >
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-xl font-semibold">Short answer</h2>
        <span className="rounded-md border border-answer-border px-2 py-0.5 text-[11px] font-semibold tracking-[0.04em] text-accent-ink uppercase">
          Quotes only
        </span>
      </div>
      <div className="flex flex-col gap-2">
        <Button
          onClick={write}
          disabled={running || !webGpu}
          className="h-auto min-h-11 max-w-full py-2 text-left font-semibold whitespace-normal"
        >
          Write a short answer (downloads about {ANSWER_MODEL_DOWNLOAD_MB} MB)
        </Button>
        <span className="text-xs text-muted-foreground">Built with Llama</span>
      </div>
      {!webGpu ? (
        <p className="break-words text-muted-foreground">
          This browser has no WebGPU, so it can&apos;t write an answer. The results below are unchanged.
        </p>
      ) : null}
      <div aria-live="polite">
        {state.phase === "running" ? (
          <p role="status" className="break-words text-muted-foreground">
            {state.progress === null
              ? "Working on the answer…"
              : state.progress < 1
                ? `Downloading the model: ${Math.round(state.progress * 100)}%`
                : "Writing the answer… 100% downloaded"}
          </p>
        ) : null}
        {state.phase === "done" ? <Outcome outcome={state.outcome} articles={articles} onCitation={onCitation} /> : null}
      </div>
    </section>
  );
}

function Outcome({
  outcome,
  articles,
  onCitation,
}: {
  outcome: AnswerOutcome | "failed";
  articles: ArticleView[];
  onCitation?: (sentenceId: string) => void;
}) {
  if (outcome === "failed" || outcome.status === "model_error") return <p role="status">{NO_ANSWER}</p>;
  if (outcome.status === "held_back") {
    // SPEC-017 D3: only the answer-eval build exposes the words grounding named, for the live eval to read.
    const words = answerEvalHookEnabled() && outcome.missingWords?.length ? outcome.missingWords.join(" ") : undefined;
    // SPEC-022 D7: and a citation hold-back's problem lines.
    const problems =
      answerEvalHookEnabled() && outcome.citationProblems?.length ? outcome.citationProblems.join(" | ") : undefined;
    return (
      <p role="status" data-held-back-words={words} data-citation-problems={problems}>
        {HELD_BACK[outcome.check]}
      </p>
    );
  }
  if (outcome.status === "not_enough_evidence") return <p role="status">{NOT_ENOUGH}</p>;
  // SPEC-021 D5: only the answer-eval build exposes how many claims were dropped and their words.
  const dropped = outcome.droppedClaims ?? 0;
  const hook = answerEvalHookEnabled();
  const titles = new Map(articles.map((a) => [a.record.pmid, a.record.title]));
  // SPEC-030 D3, D4: scores only while answer metrics are on and the outcome carries findings.
  const findings = answerMetricsShown() ? outcome.findings : undefined;
  const byQuote = new Map(findings?.quotes.map((q) => [q.sentenceId, q]));
  return (
    <div
      className="flex flex-col gap-2"
      data-testid="answer"
      data-dropped-claims={hook ? String(dropped) : undefined}
      data-held-back-words={hook && outcome.missingWords?.length ? outcome.missingWords.join(" ") : undefined}
    >
      {findings ? <FindingsSummary summary={answerSummary(findings, articles.length)} /> : null}
      <p className="text-xs font-medium">{ANSWER_LABEL}</p>
      <p>{ANSWER_LEAD}</p>
      {/* SPEC-023 D8: each quote word for word, in quotation marks, with its paper's title and its link. */}
      <ul className="flex flex-col gap-3">
        {outcome.claims.map((c, i) => {
          const title = titles.get(c.citations[0]?.pmid ?? "");
          return (
            <li key={i} className="flex flex-col gap-2 rounded-xl bg-white/[0.06] px-3.5 py-3 break-words">
              <span className="leading-relaxed">
                {`\u201c${c.text}\u201d`}{" "}
              </span>
              {title ? <span className="text-xs text-muted-foreground">{title}{" "}</span> : null}
              <span className="flex flex-wrap gap-1.5">
              {c.citations.map((s) => (
                <a
                  key={s.id}
                  href={`#s-${s.id}`}
                  className="rounded-md bg-accent-ink px-2 py-1 font-mono text-xs text-background no-underline hover:opacity-90"
                  onClick={(e) => {
                    // The target is on the page unless a filter hides the card; then the page clears filters first.
                    if (document.getElementById(`s-${s.id}`)) return;
                    e.preventDefault();
                    onCitation?.(s.id);
                  }}
                >
                  [{s.id}]
                </a>
              ))}
              </span>
              {findings ? <ScoreChips metrics={byQuote.get(c.citations[0]?.id ?? "")?.metrics ?? []} /> : null}
            </li>
          );
        })}
      </ul>
      {findings ? <ScoreTable groups={findings.groups} /> : null}
      {dropped > 0 ? <p className="text-xs">{droppedLine(dropped)}</p> : null}
    </div>
  );
}

/** SPEC-021 D6, reworded for SPEC-023: the note under an answer that lost picks to the checks. */
function droppedLine(n: number): string {
  return `Left out ${n} picked ${n === 1 ? "sentence" : "sentences"} that did not pass the checks.`;
}
