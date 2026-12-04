import { Annotation, END, START, StateGraph } from "@langchain/langgraph/web";

import { RECURSION_LIMIT, SENTENCES_PER_PAPER, metricsShown } from "@/lib/config";
import { criteriaSentences } from "@/lib/evidence/criteria";
import { highlightTerms, topSentences } from "@/lib/evidence/highlight";
import { extractMetrics, type Metric } from "@/lib/evidence/metrics";
import { splitSentences, type EvidenceSentence } from "@/lib/evidence/sentences";
import { studyType } from "@/lib/evidence/study-type";
import { checkInput } from "@/lib/guards/input";
import { checkScope } from "@/lib/guards/scope";
import { PubmedUnavailableError, type PubmedClient, type SearchResult } from "@/lib/pubmed/client";
import { buildQueries } from "@/lib/pubmed/query";
import type { PubmedRecord } from "@/lib/types";

/** One paper as the results screen shows it. `citations` is null until iCite answers. */
export interface ArticleView {
  record: PubmedRecord;
  /** 1-based position in PubMed's list. */
  rank: number;
  sentences: EvidenceSentence[];
  top: EvidenceSentence[];
  criteria: EvidenceSentence[];
  metrics: Metric[];
  studyType: ReturnType<typeof studyType>;
  citations: number | null;
}

/** The graph's node names. Fixed words, safe to keep in diagnostics. */
export type NodeName = "input_guard" | "build_query" | "search" | "fetch" | "rank" | "extract";

/** How long each node that ran took, in run order. A run that stops or fails ends at the node that did it. */
export interface NodeTiming {
  name: NodeName;
  ms: number;
}

export type SearchOutcome =
  | { status: "ok"; search: SearchResult; articles: ArticleView[]; timings: NodeTiming[] }
  | { status: "stopped"; reason: "empty" | "phi" | "scope" | "no_topic"; message: string; timings: NodeTiming[] }
  | { status: "error"; code: "pubmed_unavailable"; timings: NodeTiming[] };

type Stopped = Omit<Extract<SearchOutcome, { status: "stopped" }>, "timings">;

/** Fixed texts: short, plain, and never built from the visitor's words. */
const MESSAGES = {
  empty: "Please type a question.",
  phi: "Please remove patient details.",
  no_topic: "Please add a topic, such as a condition, a treatment or an outcome.",
} as const;

const State = Annotation.Root({
  question: Annotation<string>(),
  query: Annotation<string | undefined>(),
  queries: Annotation<string[]>(),
  stopped: Annotation<Stopped | undefined>(),
  failed: Annotation<boolean>(),
  found: Annotation<SearchResult | undefined>(),
  records: Annotation<PubmedRecord[]>(),
  articles: Annotation<ArticleView[]>(),
});
type S = typeof State.State;

function guard(text: string): Stopped | undefined {
  const input = checkInput(text);
  if (!input.ok) {
    return input.reason === "empty"
      ? { status: "stopped", reason: "empty", message: MESSAGES.empty }
      : { status: "stopped", reason: "phi", message: MESSAGES.phi };
  }
  const scope = checkScope(text);
  if (!scope.inScope) {
    return { status: "stopped", reason: "scope", message: scope.message ?? "" };
  }
  return undefined;
}

type Client = Pick<PubmedClient, "search" | "fetchRecords">;

/**
 * Run the search half of the graph (SPEC-001 §5):
 * input_guard -> build_query -> search -> fetch -> rank -> extract.
 * Questions that are stopped make no client call. A cancel rejects with AbortError; PubMed trouble is an
 * outcome. Nothing here records runs or reads settings (SPEC-006 D3).
 */
export async function runSearch(
  input: { question: string; query?: string },
  deps: {
    client: Client;
    /** Clock in ms; tests inject one. */
    now?: () => number;
    /** SPEC-011: with false, `extract` never reads metrics. Defaults to metricsShown(). */
    showMetrics?: boolean;
  },
  signal?: AbortSignal,
): Promise<SearchOutcome> {
  const { client } = deps;
  const now = deps.now ?? (() => performance.now());
  const showMetrics = deps.showMetrics ?? metricsShown();
  const timings: NodeTiming[] = [];
  /** Wraps a node so its time is saved, even if it throws. */
  const timed =
    <A extends unknown[], R>(name: NodeName, fn: (...a: A) => R | Promise<R>) =>
    async (...a: A): Promise<R> => {
      const t0 = now();
      try {
        return await fn(...a);
      } finally {
        timings.push({ name, ms: Math.max(0, now() - t0) });
      }
    };

  const graph = new StateGraph(State)
    .addNode("input_guard", timed("input_guard", (s: S) => {
      // An edited query goes through the same guards as the question.
      const stopped = guard(s.question) ?? (s.query !== undefined ? guard(s.query) : undefined);
      return { stopped };
    }))
    .addNode("build_query", timed("build_query", (s: S) => {
      if (s.query !== undefined) return { queries: [s.query] };
      const queries = buildQueries(s.question);
      if (queries.length === 0) {
        return { queries, stopped: { status: "stopped", reason: "no_topic", message: MESSAGES.no_topic } as Stopped };
      }
      return { queries };
    }))
    .addNode("search", timed("search", async (s: S) => {
      try {
        return { found: await client.search(s.queries, signal) };
      } catch (e) {
        if (e instanceof PubmedUnavailableError) return { failed: true };
        throw e;
      }
    }))
    .addNode("fetch", timed("fetch", async (s: S) => {
      const pmids = s.found?.pmids ?? [];
      if (pmids.length === 0) return { records: [] };
      try {
        return { records: await client.fetchRecords(pmids, signal) };
      } catch (e) {
        if (e instanceof PubmedUnavailableError) return { failed: true };
        throw e;
      }
    }))
    .addNode("rank", timed("rank", (s: S) => {
      // PubMed's order is the default (R10): rank is the 1-based position in its list.
      const position = new Map((s.found?.pmids ?? []).map((pmid, i) => [pmid, i + 1]));
      const ranked = s.records
        .map((record) => ({ record, rank: position.get(record.pmid) ?? Number.MAX_SAFE_INTEGER }))
        .sort((a, b) => a.rank - b.rank);
      return {
        articles: ranked.map(
          ({ record, rank }): ArticleView => ({
            record,
            rank,
            sentences: [],
            top: [],
            criteria: [],
            metrics: [],
            studyType: studyType(record),
            citations: null,
          }),
        ),
      };
    }))
    .addNode("extract", timed("extract", (s: S) => {
      const terms = highlightTerms(s.question, s.found?.translation ?? "");
      return {
        articles: s.articles.map((a) => {
          const sentences = splitSentences(a.record);
          return {
            ...a,
            sentences,
            top: topSentences(sentences, terms, SENTENCES_PER_PAPER),
            criteria: criteriaSentences(sentences),
            metrics: showMetrics ? extractMetrics(sentences) : [],
          };
        }),
      };
    }))
    .addEdge(START, "input_guard")
    .addConditionalEdges("input_guard", (s: S) => (s.stopped ? END : "build_query"))
    .addConditionalEdges("build_query", (s: S) => (s.stopped ? END : "search"))
    .addConditionalEdges("search", (s: S) => (s.failed ? END : "fetch"))
    .addConditionalEdges("fetch", (s: S) => (s.failed ? END : "rank"))
    .addEdge("rank", "extract")
    .addEdge("extract", END)
    .compile();

  const out = await graph.invoke(
    { question: input.question, query: input.query, queries: [], failed: false, records: [], articles: [] },
    { recursionLimit: RECURSION_LIMIT, signal },
  );
  if (signal?.aborted) throw new DOMException("The search was cancelled", "AbortError");
  if (out.stopped) return { ...out.stopped, timings };
  if (out.failed || !out.found) return { status: "error", code: "pubmed_unavailable", timings };
  return { status: "ok", search: out.found, articles: out.articles, timings };
}
