import { Annotation, END, START, StateGraph } from "@langchain/langgraph/web";

import { checkPicks } from "@/lib/answer/checks";
import { answerFindings, type AnswerFindings } from "@/lib/answer/findings";
import { modelErrorCode, type AnswerModel, type ModelErrorCode } from "@/lib/answer/model";
import { buildMessages, parseDraft, stripMarkers } from "@/lib/answer/prompt";
import { selectEvidence } from "@/lib/answer/select";
import type { AnswerCheck, Draft, VerifiedClaim } from "@/lib/answer/types";
import {
  ANSWER_TIMEOUT_S,
  MAX_ANSWER_TOKENS,
  MAX_QUOTED_SENTENCES,
  MAX_SYNTH_ATTEMPTS,
  RECURSION_LIMIT,
  SENTENCES_PER_PAPER,
  metricsShown,
} from "@/lib/config";
import { criteriaSentences } from "@/lib/evidence/criteria";
import { highlightTerms, topSentences } from "@/lib/evidence/highlight";
import { extractMetrics, type Metric } from "@/lib/evidence/metrics";
import { splitSentences, type EvidenceSentence } from "@/lib/evidence/sentences";
import { studyType } from "@/lib/evidence/study-type";
import { checkInput } from "@/lib/guards/input";
import { checkOutput } from "@/lib/guards/output";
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
export type NodeName =
  | "input_guard"
  | "build_query"
  | "search"
  | "fetch"
  | "rank"
  | "extract"
  | "select_evidence"
  | "generate"
  | "verify"
  | "output_guard";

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

/**
 * Wraps a node so its time is saved in `timings`, even if the node throws. `closeOpen` saves the nodes still
 * running right now (for a timeout or cancel, when the graph stops waiting before a node settles); a node that
 * was closed this way adds nothing when it settles later.
 */
function makeTimed(now: () => number, timings: NodeTiming[]) {
  const running = new Set<{ name: NodeName; t0: number; closed: boolean }>();
  const timed =
    <A extends unknown[], R>(name: NodeName, fn: (...a: A) => R | Promise<R>) =>
    async (...a: A): Promise<R> => {
      const r = { name, t0: now(), closed: false };
      running.add(r);
      try {
        return await fn(...a);
      } finally {
        running.delete(r);
        if (!r.closed) timings.push({ name, ms: Math.max(0, now() - r.t0) });
      }
    };
  const closeOpen = () => {
    for (const r of running) {
      r.closed = true;
      timings.push({ name: r.name, ms: Math.max(0, now() - r.t0) });
    }
    running.clear();
  };
  return Object.assign(timed, { closeOpen });
}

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
  const timed = makeTimed(now, timings);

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

/** R15, worded by SPEC-023 D8: every shown answer carries this label. */
export const ANSWER_LABEL =
  "Sentences picked by a small AI model and quoted word for word from the abstracts. No person has reviewed the choice.";

/** SPEC-023 D8: the fixed line above the quotes. Never built from model output. */
export const ANSWER_LEAD = "Sentences from the abstracts that the model picked for your question:";

/** Why an attempt was retried: the check it failed, or an unreadable reply. */
export type RetryReason = AnswerCheck | "unreadable";

/** `retried` lists, in order, why each retried attempt failed (ISSUE-019); runAnswer always sets it. */
export type AnswerOutcome = (
  | {
      status: "answered";
      /** SPEC-023 D2: one claim per quoted sentence; its text is the evidence sentence, its one citation that sentence. */
      claims: VerifiedClaim[];
      /** SPEC-030 D1: the scores read from each quoted sentence on its own, and their groups. */
      findings: AnswerFindings;
      timings: NodeTiming[];
      /** SPEC-023: how many picks the citation, relevance and output checks dropped from the shown answer (0 when none). */
      droppedClaims: number;
      /** SPEC-021 D5: when claims were dropped, the question words they used without support. In memory only. */
      missingWords?: string[];
    }
  | { status: "not_enough_evidence"; timings: NodeTiming[] }
  | {
      status: "held_back";
      check: AnswerCheck;
      timings: NodeTiming[];
      /** For a grounding hold-back: the question words the last attempt used without support (SPEC-017 D3). In memory only. */
      missingWords?: string[];
      /** For a citation hold-back: the last attempt's problem lines (pick numbers and sentence IDs, SPEC-022 D7). In memory only. */
      citationProblems?: string[];
    }
  | { status: "model_error"; code: ModelErrorCode | "timeout" | "unreadable"; timings: NodeTiming[] }
) & { retried?: RetryReason[] };

/** Fixed text sent back when a reply was not the JSON shape asked for. */
const UNREADABLE_FEEDBACK = "Your reply was not the JSON object asked for. Return only that JSON.";
/** Most problems sent back on a retry. */
const MAX_FEEDBACK_PROBLEMS = 5;

interface Failure {
  check: RetryReason;
  problems: string[];
}

const AnswerState = Annotation.Root({
  question: Annotation<string>(),
  articles: Annotation<ArticleView[]>(),
  evidence: Annotation<EvidenceSentence[]>(),
  attempts: Annotation<number>(),
  feedback: Annotation<string | null>(),
  draft: Annotation<Draft | null>(),
  verified: Annotation<VerifiedClaim[] | null>(),
  dropped: Annotation<number>(),
  failed: Annotation<Failure | null>(),
  modelCode: Annotation<ModelErrorCode | null>(),
});
type A = typeof AnswerState.State;

/** The state update for a failed check. Problems are cleaned of marker text before they can be sent back. */
function failure(check: Failure["check"], problems: string[]) {
  const feedback = problems.slice(0, MAX_FEEDBACK_PROBLEMS).map(stripMarkers).join("; ");
  return { failed: { check, problems } as Failure, feedback };
}

/**
 * Run the answer half of the graph (SPEC-001 §5), after a search:
 * select_evidence -> generate -> verify -> output_guard, with generate retried after any failed check while
 * attempts remain (MAX_SYNTH_ATTEMPTS). No evidence ends the run before the model is loaded. The model loads
 * once, inside the first generate; ANSWER_TIMEOUT_S starts when that load finishes and covers every attempt.
 * A cancel rejects with AbortError; model trouble, a timeout and held-back answers are outcomes.
 */
export async function runAnswer(
  input: { question: string; articles: ArticleView[] },
  deps: {
    model: AnswerModel;
    /** Clock in ms; tests inject one. */
    now?: () => number;
    /** Download progress, 0 to 1, passed to the model's load. */
    onProgress?: (fraction: number) => void;
  },
  signal?: AbortSignal,
): Promise<AnswerOutcome> {
  const { model } = deps;
  const now = deps.now ?? (() => performance.now());
  const cancelled = () => new DOMException("The answer was cancelled", "AbortError");
  if (signal?.aborted) throw cancelled();

  const timings: NodeTiming[] = [];
  const timed = makeTimed(now, timings);
  const retried: RetryReason[] = [];
  let citationProblems: string[] = [];
  /** SPEC-023 D5: each paper's title, by PMID, for the relevance check. */
  const titles = new Map(input.articles.map((a) => [a.record.pmid, a.record.title]));
  // One controller for the whole run: the visitor's cancel and the timeout both abort it.
  const inner = new AbortController();
  const onCancel = () => inner.abort();
  signal?.addEventListener("abort", onCancel, { once: true });
  let timedOut = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const armTimer = () => {
    if (timer !== undefined) return;
    timer = setTimeout(() => {
      timedOut = true;
      inner.abort();
    }, ANSWER_TIMEOUT_S * 1000);
  };
  let loading: Promise<void> | undefined;
  const loadOnce = () => (loading ??= model.load(deps.onProgress ?? (() => {}), inner.signal));

  const retryOrEnd = (s: A) => (s.attempts < MAX_SYNTH_ATTEMPTS ? "generate" : END);

  const graph = new StateGraph(AnswerState)
    .addNode("select_evidence", timed("select_evidence", (s: A) => ({ evidence: selectEvidence(s.articles, s.question) })))
    .addNode("generate", timed("generate", async (s: A) => {
      if (s.failed) retried.push(s.failed.check);
      try {
        await loadOnce();
        armTimer();
        const previous = s.failed ? s.draft?.sentenceIds : undefined;
        const messages = buildMessages(input.question, s.evidence, s.feedback ?? undefined, s.failed?.check, previous);
        const text = await model.generate(messages, { maxTokens: MAX_ANSWER_TOKENS, signal: inner.signal });
        const attempts = s.attempts + 1;
        const draft = parseDraft(text);
        if (!draft) return { attempts, draft: null, ...failure("unreadable", [UNREADABLE_FEEDBACK]) };
        return { attempts, draft, failed: null };
      } catch (e) {
        if (inner.signal.aborted) throw e; // a cancel or the timeout: runAnswer decides which
        return { modelCode: modelErrorCode(e) };
      }
    }))
    .addNode("verify", timed("verify", (s: A) => {
      // SPEC-023 D4, D5: each pick is checked on its own; a bad pick is dropped, and the retry is only for when none
      // is left. The shown text is the evidence sentence, never the model's (D2).
      const checked = checkPicks(s.question, s.draft?.sentenceIds ?? [], s.evidence, titles);
      citationProblems = checked.citationProblems;
      if (checked.failed === "citation") return failure("citation", checked.citationProblems);
      if (checked.failed === "relevance") return failure("relevance", checked.relevanceProblems);
      const verified = checked.kept.map((sentence) => ({ text: sentence.text, citations: [sentence] }));
      return { verified, dropped: checked.citationProblems.length + checked.relevanceProblems.length, failed: null };
    }))
    .addNode("output_guard", timed("output_guard", (s: A) => {
      // SPEC-023 D6: the guard runs on each quote, and a quote it flags is dropped. D3: the cap applies after it.
      // Picks past the cap passed every check, so they are not counted as dropped.
      const results = (s.verified ?? []).map((c) => ({ claim: c, out: checkOutput(c.text) }));
      const safe = results.filter((r) => r.out.ok).map((r) => r.claim);
      if (safe.length === 0) return failure("output", [...new Set(results.flatMap((r) => r.out.reasons))].sort());
      return { verified: safe.slice(0, MAX_QUOTED_SENTENCES), dropped: s.dropped + (results.length - safe.length), failed: null };
    }))
    .addEdge(START, "select_evidence")
    .addConditionalEdges("select_evidence", (s: A) => (s.evidence.length === 0 ? END : "generate"))
    .addConditionalEdges("generate", (s: A) => {
      if (s.modelCode) return END;
      if (s.failed) return retryOrEnd(s);
      return s.draft?.status === "answered" ? "verify" : END;
    })
    .addConditionalEdges("verify", (s: A) => (s.failed ? retryOrEnd(s) : "output_guard"))
    .addConditionalEdges("output_guard", (s: A) => (s.failed ? retryOrEnd(s) : END))
    .compile();

  let out: A;
  try {
    out = await graph.invoke(
      {
        question: input.question,
        articles: input.articles,
        evidence: [],
        attempts: 0,
        feedback: null,
        draft: null,
        verified: null,
        dropped: 0,
        failed: null,
        modelCode: null,
      },
      { recursionLimit: RECURSION_LIMIT, signal: inner.signal },
    );
  } catch (e) {
    timed.closeOpen();
    if (signal?.aborted) throw cancelled();
    if (timedOut) return { status: "model_error", code: "timeout", timings: [...timings], retried: [...retried] };
    throw e;
  } finally {
    if (timer !== undefined) clearTimeout(timer);
    signal?.removeEventListener("abort", onCancel);
  }
  if (signal?.aborted) throw cancelled();

  if (out.modelCode) return { status: "model_error", code: out.modelCode, timings: [...timings], retried: [...retried] };
  if (out.failed?.check === "unreadable") return { status: "model_error", code: "unreadable", timings: [...timings], retried: [...retried] };
  if (out.failed) {
    const cites = out.failed.check === "citation" ? { citationProblems: citationProblems.slice(0, MAX_FEEDBACK_PROBLEMS) } : {};
    return { status: "held_back", check: out.failed.check, timings: [...timings], retried: [...retried], ...cites };
  }
  if (out.evidence.length === 0 || out.draft?.status !== "answered") return { status: "not_enough_evidence", timings: [...timings], retried: [...retried] };
  const claims = out.verified ?? [];
  return { status: "answered", claims, findings: answerFindings(claims), droppedClaims: out.dropped, timings: [...timings], retried: [...retried] };
}
