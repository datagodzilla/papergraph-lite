"use client";

import * as React from "react";

import { ArticleCard, type MetricsState } from "@/components/results/article-card";
import { Filters, NO_FILTERS, applyFilters, type Filters as FilterState } from "@/components/results/filters";
import { Pager, pageSlice } from "@/components/results/pager";
import { RankedResults, SUMMARY_ORDER } from "@/components/results/rank-switch";
import { ResultsTable } from "@/components/results/results-table";
import { QueryEditor, SearchForm } from "@/components/results/search-form";
import { AnswerPanel } from "@/components/answer/answer-panel";
import { WhyTrust } from "@/components/answer/why-trust";
import { DiagnosticsPanel } from "@/components/diagnostics-panel";
import { RunStrip, type StripPhase } from "@/components/run-strip";
import { ScrollButtons } from "@/components/scroll-buttons";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { record as recordRun } from "@/lib/diagnostics";
import { highlightTerms } from "@/lib/evidence/highlight";
import type { EvidenceSentence } from "@/lib/evidence/sentences";
import { runSearch, type ArticleView, type SearchOutcome } from "@/lib/graph";
import { addCitations, citationCounts } from "@/lib/icite";
import { stepsFor } from "@/lib/run-steps";
import { PAGE_SIZE, answerShown, metricLabelTimeoutS, metricsShown } from "@/lib/config";
import { hasWebGpu } from "@/lib/answer/model";
import { useModelReady } from "@/lib/answer/shared-model";
import { usePageMetrics } from "@/components/results/use-page-metrics";
import type { PairScorer, RankOrder } from "@/lib/rank/medcpt";
import { allowedFetch } from "@/lib/net";
import { cn } from "@/lib/utils";
import { PubmedClient, realNow, realSleep } from "@/lib/pubmed/client";

const noSubscription = () => () => {};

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

  const phase: StripPhase =
    view.phase === "idle"
      ? "idle"
      : view.phase === "loading"
        ? "loading"
        : view.outcome.status !== "ok"
          ? "failed"
          : view.citationsPending
            ? "citations"
            : "done";

  return (
    <div className="flex w-full min-w-0 flex-col">
      {/* SPEC-036 D4: the hero band. */}
      <section aria-label="Search" className="border-b bg-card">
        <div className="mx-auto flex w-full max-w-[1360px] min-w-0 flex-col gap-5 px-4 pt-9 pb-7 sm:px-6">
          <div className="flex max-w-3xl flex-col gap-1.5">
            <p className="text-3xl leading-[1.1] font-semibold tracking-[-0.035em] sm:text-[40px]">
              Ask PubMed a clinical question. Read the evidence, sentence by sentence.
            </p>
            <p className="text-base text-muted-foreground">
              Every quote links back to the abstract sentence it came from. The optional short answer only quotes: the
              model in your browser writes no text of its own.
            </p>
          </div>
          <SearchForm
            question={question}
            onQuestionChange={setQuestion}
            onSearch={() => start({ question })}
            busy={busy}
            onExample={(q) => {
              setQuestion(q);
              start({ question: q });
            }}
          />
        </div>
      </section>

      <div className="mx-auto flex w-full max-w-[1360px] min-w-0 flex-col gap-5 px-4 py-5 sm:px-6">
        <RunStrip phase={phase} />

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
        <ScrollButtons />
      </div>
    </div>
  );
}

/**
 * SPEC-030 S2: renders nothing. It sits in the list's output, so it sees every change of search, order or filters,
 * including a switch change that re-renders only the list. A new key forgets the stored page, so coming back to an
 * earlier key starts at page 1. A page a quote link stored under the new key is kept; citation counts keep the key.
 */
function PageReset({ pageKey, stored, reset }: { pageKey: string; stored: string; reset: () => void }) {
  React.useEffect(() => {
    if (stored !== pageKey) reset();
    // Only a change of key matters; `stored` and `reset` are read as of that render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pageKey]);
  return null;
}

/**
 * The visible page's table and cards. It labels this page's papers with the shared model (SPEC-031 D4, D10) and hands
 * each card and the table the metrics found. Nothing is labelled until the visitor has loaded the model.
 */
function PageList({
  articles,
  terms,
  citationsPending,
  quoted,
}: {
  articles: ArticleView[];
  terms: string[];
  citationsPending: boolean;
  quoted: EvidenceSentence[];
}) {
  const show = metricsShown();
  const timeoutS = metricLabelTimeoutS();
  const ready = useModelReady();
  // Server and first client render assume WebGPU (as the answer panel does); the browser's real answer follows.
  const webGpu = React.useSyncExternalStore(noSubscription, hasWebGpu, () => true);
  const pageMetrics = usePageMetrics(articles, { show, ready, timeoutS });
  // One state per paper: "no_webgpu" without WebGPU, "unavailable" until the model is loaded and a budget is set, then the hook's state.
  const stateOf = (pmid: string): MetricsState =>
    !webGpu ? "no_webgpu" : !ready || timeoutS === null ? "unavailable" : (pageMetrics.state.get(pmid) ?? "waiting");
  const states = new Map(articles.map((a) => [a.record.pmid, stateOf(a.record.pmid)]));
  // SPEC-036 D8: each card's citation bar is scaled to this page's most-cited paper.
  const maxCitations = Math.max(0, ...articles.map((a) => a.citations ?? 0));
  return (
    <>
      <ResultsTable articles={articles} terms={terms} citationsPending={citationsPending} metrics={pageMetrics.byPmid} metricsState={states} />
      <div className="flex w-full flex-col gap-3">
        {articles.map((a) => (
          <ArticleCard
            key={a.record.pmid}
            article={a}
            terms={terms}
            citationsPending={citationsPending}
            metrics={pageMetrics.byPmid.get(a.record.pmid) ?? []}
            metricsState={states.get(a.record.pmid) ?? "waiting"}
            quoted={quoted.filter((s) => s.pmid === a.record.pmid)}
            maxCitations={maxCitations}
          />
        ))}
      </div>
    </>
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
  // SPEC-030 D5: the page is kept with the key it was set under (search, order, filters). Another key reads as page 1.
  const searchKey = `${question}\u0000${outcome.articles.map((a) => a.record.pmid).join(",")}`;
  const keyOf = (order: RankOrder, f: FilterState) => `${searchKey}\u0001${order}\u0001${JSON.stringify(f)}`;
  const [pageState, setPageState] = React.useState<{ key: string; page: number }>({ key: "", page: 1 });
  // The list in the order in use, set while the list renders, so a quote link can find its paper.
  const current = React.useRef<{ ordered: ArticleView[]; order: RankOrder }>({ ordered: outcome.articles, order: "pubmed" });
  // A citation whose card a filter hides or another page holds: clear the filters, open the paper's page, then scroll
  // to the sentence once it is rendered.
  const reveal = React.useRef<string | null>(null);
  React.useEffect(() => {
    const el = reveal.current ? document.getElementById(`s-${reveal.current}`) : null;
    if (!el) return;
    el.scrollIntoView({ block: "center" });
    reveal.current = null;
  });
  // Review I2: paging from the bottom pager sets this, and the effect below then brings the top pager into view.
  const topPager = React.useRef<HTMLElement | null>(null);
  const toTopPager = React.useRef(false);
  React.useEffect(() => {
    if (!toTopPager.current) return;
    toTopPager.current = false;
    const el = topPager.current;
    if (!el) return;
    const reduce = typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollIntoView({ block: "start", behavior: reduce ? "auto" : "smooth" });
    // The button that was clicked may now be disabled. data-moved draws the pager's ring until focus leaves (S30-F1).
    el.setAttribute("data-moved", "");
    el.addEventListener("blur", () => el.removeAttribute("data-moved"), { once: true });
    el.focus({ preventScroll: true });
  });
  const onCitation = (sentenceId: string) => {
    reveal.current = sentenceId;
    const pmid = sentenceId.split(":")[0];
    const at = current.current.ordered.findIndex((a) => a.record.pmid === pmid);
    if (at >= 0) setPageState({ key: keyOf(current.current.order, NO_FILTERS), page: Math.floor(at / PAGE_SIZE) + 1 });
    onFilters(NO_FILTERS);
  };
  return (
    <>
      {/* Starts closed so the answer and papers come first (Max, 2026-12-17). Unkeyed, so it stays open across a re-run. */}
      <details className="w-full rounded-xl border bg-subtle px-3.5 py-2.5 text-sm text-foreground-2" data-testid="pubmed-query">
        <summary className="min-h-6 cursor-pointer font-semibold">The PubMed query</summary>
        <div className="mt-3 flex flex-col gap-2">
          <QueryEditor key={outcome.search.query} sent={outcome.search.query} onRun={onRunQuery} busy={busy} />
          {outcome.search.translation ? (
            <p className="break-words text-xs text-muted-foreground">
              PubMed read the query as:{" "}
              <code className="rounded-md border bg-card px-1.5 py-0.5 font-mono text-foreground">{outcome.search.translation}</code>
            </p>
          ) : null}
        </div>
      </details>
      {outcome.articles.length === 0 ? (
        <p role="status" className="rounded-xl border bg-card p-4 text-sm">
          PubMed found no papers for this query. Try fewer or different words.
        </p>
      ) : (
        // SPEC-036 D6: filters, results and the answer side by side from xl; one column, answer first, below that.
        <div
          className={cn(
            "grid w-full min-w-0 items-start gap-5",
            answerShown() ? "xl:grid-cols-[250px_minmax(0,1fr)_370px]" : "xl:grid-cols-[250px_minmax(0,1fr)]",
          )}
        >
          {answerShown() ? (
            <aside aria-label="Answer" className="flex min-w-0 flex-col gap-4 xl:sticky xl:top-4 xl:col-start-3 xl:row-start-1 xl:max-h-[calc(100vh-2rem)] xl:overflow-y-auto">
              <AnswerSlot question={question} articles={outcome.articles} onQuotes={onQuotes} onCitation={onCitation} />
              <WhyTrust />
            </aside>
          ) : null}
          <aside aria-label="Filters" className="min-w-0 xl:col-start-1 xl:row-start-1">
            <Filters articles={outcome.articles} value={filters} onChange={onFilters} />
          </aside>
          <section aria-label="Results" className="flex min-w-0 flex-col gap-3 xl:col-start-2 xl:row-start-1">
            <RankedResults
              key={searchKey}
              question={question}
              articles={outcome.articles}
              {...(loadScorer ? { loadScorer } : {})}
              render={(ordered, order) => {
                // Ranking covers every paper; the filters then pick from the ranked list, so changing a filter keeps the order.
                const visible = applyFilters(ordered, filters);
                const key = keyOf(order, filters);
                current.current = { ordered, order };
                const pg = pageSlice(visible, pageState.key === key ? pageState.page : 1, PAGE_SIZE);
                const pager = (label: string, fromBottom: boolean) => (
                  <Pager
                    page={pg.page}
                    pages={pg.pages}
                    from={pg.from}
                    to={pg.to}
                    total={visible.length}
                    onPage={(page) => {
                      if (fromBottom) toTopPager.current = true;
                      setPageState({ key, page });
                    }}
                    label={label}
                    {...(fromBottom ? {} : { navRef: topPager })}
                  />
                );
                return (
                  <>
                    <PageReset pageKey={key} stored={pageState.key} reset={() => setPageState({ key, page: 1 })} />
                    <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                      <h2 className="text-[22px] font-semibold">Papers</h2>
                      <p className="text-[13px] text-muted-foreground" data-testid="summary">
                        {SUMMARY_ORDER[order]} · {outcome.search.count.toLocaleString("en-US")} papers found ·{" "}
                        {visible.length === 0 ? "none shown" : `showing ${pg.from}–${pg.to} of ${visible.length}`}
                      </p>
                    </div>
                    {visible.length === 0 ? (
                      <p role="status" className="rounded-xl border border-dashed border-input bg-card p-6 text-center text-sm text-muted-foreground">
                        No paper matches these filters.
                      </p>
                    ) : (
                      <>
                        {pager("Result pages, top", false)}
                        <PageList articles={pg.items} terms={terms} citationsPending={citationsPending} quoted={quoted} />
                        {pager("Result pages, bottom", true)}
                      </>
                    )}
                  </>
                );
              }}
            />
          </section>
        </div>
      )}
    </>
  );
}
