"use client";

import * as React from "react";

import { ArticleCard } from "@/components/results/article-card";
import { Filters, NO_FILTERS, applyFilters, type Filters as FilterState } from "@/components/results/filters";
import { RankedResults, SUMMARY_ORDER } from "@/components/results/rank-switch";
import { ResultsTable } from "@/components/results/results-table";
import { QueryEditor, SearchForm } from "@/components/results/search-form";
import { AnswerPanel } from "@/components/answer/answer-panel";
import { DiagnosticsPanel } from "@/components/diagnostics-panel";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { record as recordRun } from "@/lib/diagnostics";
import { highlightTerms } from "@/lib/evidence/highlight";
import type { EvidenceSentence } from "@/lib/evidence/sentences";
import { runSearch, type SearchOutcome } from "@/lib/graph";
import { addCitations, citationCounts } from "@/lib/icite";
import { stepsFor } from "@/lib/run-steps";
import { answerShown } from "@/lib/config";
import type { PairScorer } from "@/lib/rank/medcpt";
import { allowedFetch } from "@/lib/net";
import { PubmedClient, realNow, realSleep } from "@/lib/pubmed/client";

/** One client for the page's lifetime, so the 3-requests-a-second limit holds across searches (R19). */
let sharedClient: PubmedClient | undefined;
function getClient(): PubmedClient {
  sharedClient ??= new PubmedClient({ fetch: allowedFetch, now: realNow, sleep: realSleep });
  return sharedClient;
}

type View =
  | { phase: "idle" }
  | { phase: "loading" }
  | { phase: "done"; outcome: SearchOutcome; question: string; citationsPending: boolean };

/** The answer panel, only where the answer is switched on (SPEC-019 D3). With it off, nothing renders. */
export function AnswerSlot(props: React.ComponentProps<typeof AnswerPanel>) {
  return answerShown() ? <AnswerPanel {...props} /> : null;
}

export function ResultsScreen() {
  const [question, setQuestion] = React.useState("");
  const [view, setView] = React.useState<View>({ phase: "idle" });
  const [filters, setFilters] = React.useState<FilterState>(NO_FILTERS);
  const [runsSaved, setRunsSaved] = React.useState(0);
  // The sentences the shown answer quotes, so their cards can show them as citation targets (R15).
  const [quoted, setQuoted] = React.useState<EvidenceSentence[]>([]);
  const latest = React.useRef(0);
  const controller = React.useRef<AbortController | null>(null);
  const lastRun = React.useRef<{ question: string; query?: string } | null>(null);

  React.useEffect(() => () => controller.current?.abort(), []);

  /** Saves one finished run: step names, times and codes only, never any text. */
  const logRun = React.useCallback((steps: { name: string; ms: number; code: string }[], resultCount: number) => {
    recordRun({ at: new Date().toISOString(), steps, resultCount });
    setRunsSaved((n) => n + 1);
  }, []);

  const start = React.useCallback(async (input: { question: string; query?: string }) => {
    controller.current?.abort(); // cancel the old search
    const ctl = new AbortController();
    controller.current = ctl;
    const id = ++latest.current;
    lastRun.current = input;
    setFilters(NO_FILTERS);
    setQuoted([]);
    setView({ phase: "loading" });
    const t0 = performance.now();
    try {
      const outcome = await runSearch(input, { client: getClient() }, ctl.signal);
      if (id !== latest.current) return; // only the latest search may show a reply
      // One step per graph node that ran, with the check result as the code.
      const nodeSteps = stepsFor(outcome);
      if (outcome.status !== "ok" || outcome.articles.length === 0) logRun(nodeSteps, 0);
      const wantsCounts = outcome.status === "ok" && outcome.articles.length > 0;
      setView({ phase: "done", outcome, question: input.question, citationsPending: wantsCounts });
      if (outcome.status === "ok" && wantsCounts) {
        const t1 = performance.now();
        const counts = await citationCounts(
          outcome.articles.map((a) => a.record.pmid),
          ctl.signal,
        );
        if (id !== latest.current) return;
        logRun(
          [...nodeSteps, { name: "icite", ms: performance.now() - t1, code: counts.size > 0 ? "ok" : "unavailable" }],
          outcome.articles.length,
        );
        setView({
          phase: "done",
          outcome: { ...outcome, articles: addCitations(outcome.articles, counts) },
          question: input.question,
          citationsPending: false,
        });
      }
    } catch (e) {
      if (id !== latest.current) return;
      if (e instanceof DOMException && e.name === "AbortError") return;
      logRun([{ name: "search", ms: performance.now() - t0, code: "pubmed_unavailable" }], 0);
      setView({ phase: "done", outcome: { status: "error", code: "pubmed_unavailable", timings: [] }, question: input.question, citationsPending: false });
    }
  }, [logRun]);

  const busy = view.phase === "loading";
  const outcome = view.phase === "done" ? view.outcome : null;
  const terms = React.useMemo(
    () =>
      view.phase === "done" && view.outcome.status === "ok"
        ? highlightTerms(view.question, view.outcome.search.translation)
        : [],
    [view],
  );

  return (
    <div className="flex w-full min-w-0 flex-col gap-6">
      <SearchForm
        question={question}
        onQuestionChange={setQuestion}
        onSearch={() => start({ question })}
      />

      <div aria-live="polite" className="flex w-full min-w-0 flex-col gap-4">
        {view.phase === "loading" ? (
          <div aria-busy="true" role="status" className="flex w-full flex-col gap-3">
            <p className="text-sm text-muted-foreground">Searching PubMed…</p>
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-24 w-full" />
          </div>
        ) : null}

        {outcome?.status === "stopped" ? (
          <p role="alert" className="rounded-lg border p-3 text-sm">
            {outcome.message}
          </p>
        ) : null}

        {outcome?.status === "error" ? (
          <div role="alert" className="flex flex-col gap-2 rounded-lg border p-3 text-sm">
            <p>PubMed could not be reached, so there are no results. Your question is still in the box.</p>
            <div>
              <Button variant="outline" onClick={() => lastRun.current && start(lastRun.current)}>
                Try again
              </Button>
            </div>
          </div>
        ) : null}

        {view.phase === "done" && outcome?.status === "ok" ? (
          <OkResults
            outcome={outcome}
            terms={terms}
            citationsPending={view.citationsPending}
            filters={filters}
            onFilters={setFilters}
            busy={busy}
            question={view.question}
            onRunQuery={(query) => start({ question: view.question, query })}
            quoted={quoted}
            onQuotes={setQuoted}
          />
        ) : null}
      </div>

      <DiagnosticsPanel version={runsSaved} />
    </div>
  );
}

/** The results of one search: summary, filters, switch and list. Exported so tests render it with a fake scorer. */
export function OkResults({
  outcome,
  terms,
  citationsPending,
  filters,
  onFilters,
  busy,
  question,
  onRunQuery,
  quoted,
  onQuotes,
  loadScorer,
}: {
  outcome: Extract<SearchOutcome, { status: "ok" }>;
  terms: string[];
  citationsPending: boolean;
  filters: FilterState;
  onFilters: (f: FilterState) => void;
  busy: boolean;
  question: string;
  onRunQuery: (q: string) => void;
  quoted: EvidenceSentence[];
  onQuotes: (sentences: EvidenceSentence[]) => void;
  /** Tests pass a fake scorer; the page loads MedCPT. */
  loadScorer?: () => Promise<PairScorer>;
}) {
  const shown = applyFilters(outcome.articles, filters);
  // A citation whose card a filter hides: clear the filters, then scroll to the sentence once it is rendered.
  const reveal = React.useRef<string | null>(null);
  React.useEffect(() => {
    const el = reveal.current ? document.getElementById(`s-${reveal.current}`) : null;
    if (!el) return;
    el.scrollIntoView({ block: "center" });
    reveal.current = null;
  });
  const onCitation = (sentenceId: string) => {
    reveal.current = sentenceId;
    onFilters(NO_FILTERS);
  };
  return (
    <>
      <QueryEditor key={outcome.search.query} sent={outcome.search.query} onRun={onRunQuery} busy={busy} />
      {outcome.search.translation ? (
        <p className="break-words text-xs text-muted-foreground">
          PubMed read the query as: <code>{outcome.search.translation}</code>
        </p>
      ) : null}
      {outcome.articles.length === 0 ? (
        <p role="status" className="rounded-lg border p-3 text-sm">
          PubMed found no papers for this query. Try fewer or different words.
        </p>
      ) : (
        <>
          <AnswerSlot question={question} articles={outcome.articles} onQuotes={onQuotes} onCitation={onCitation} />
          <RankedResults
            key={`${question}\u0000${outcome.articles.map((a) => a.record.pmid).join(",")}`}
            question={question}
            articles={outcome.articles}
            {...(loadScorer ? { loadScorer } : {})}
            render={(ordered, order) => {
              // Ranking covers every paper; the filters then pick from the ranked list, so changing a filter keeps the order.
              const visible = applyFilters(ordered, filters);
              return (
                <>
                  <p className="text-sm" data-testid="summary">
                    {SUMMARY_ORDER[order]} · {outcome.search.count.toLocaleString("en-US")} papers found · showing {shown.length} of{" "}
                    {outcome.articles.length}
                  </p>
                  <Filters articles={outcome.articles} value={filters} onChange={onFilters} />
                  {visible.length === 0 ? (
                    <p role="status" className="text-sm">
                      No paper matches these filters.
                    </p>
                  ) : (
                    <>
                      <ResultsTable articles={visible} terms={terms} citationsPending={citationsPending} />
                      <div className="flex w-full flex-col gap-3">
                        {visible.map((a) => (
                          <ArticleCard
                            key={a.record.pmid}
                            article={a}
                            terms={terms}
                            citationsPending={citationsPending}
                            quoted={quoted.filter((s) => s.pmid === a.record.pmid)}
                          />
                        ))}
                      </div>
                    </>
                  )}
                </>
              );
            }}
          />
        </>
      )}
    </>
  );
}
