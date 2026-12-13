import path from "node:path";
import { ALLOWED_ORIGINS, RERANK_TOP } from "../../lib/config";
import type { RankOrder } from "../../lib/rank/medcpt";

// Pure helpers for e2e/medcpt-live/copy-and-run.spec.ts (M3 Task 4, SPEC-025 D3, D5, D7). Nothing here touches a
// browser or the network. The rank-run file keeps ids, PMIDs, the PubMed query, times and origins: never passage,
// question, title or abstract text.

export interface PairsQuery {
  id: string;
  text: string;
  passages: { id: string; text: string }[];
}
export interface PairsFile {
  spec: string;
  model: { repo: string; revision: string };
  queries: PairsQuery[];
}
export interface ReferenceFile {
  spec: string;
  model: { repo: string; revision: string };
  generatedAt: string;
  versions: Record<string, string>;
  /** NCBI's PyTorch logits, by passage id, unrounded. */
  scores: Record<string, number>;
}

const round4 = (x: number) => Math.round(x * 1e4) / 1e4;

/** SPEC-025 D5: highest rounded score first; equal rounded scores keep the input order. */
export function orderByScore(ids: string[], scores: number[]): string[] {
  if (scores.length !== ids.length) throw new Error(`score count ${scores.length} != ${ids.length}`);
  if (!scores.every(Number.isFinite)) throw new Error("score is not finite");
  return ids
    .map((id, i) => ({ id, i, s: round4(scores[i]) }))
    .sort((a, b) => b.s - a.s || a.i - b.i)
    .map((x) => x.id);
}

/** Checks NCBI's reference file against the pairs: same revision, a finite score for every passage. */
export function parseReference(raw: unknown, pairs: PairsFile): ReferenceFile {
  if (!raw || typeof raw !== "object") throw new Error("reference file is not an object");
  const ref = raw as ReferenceFile;
  if (ref.model?.revision !== pairs.model.revision) throw new Error("reference revision differs from the pairs file");
  if (!ref.scores || typeof ref.scores !== "object") throw new Error("reference has no scores");
  for (const q of pairs.queries)
    for (const p of q.passages) {
      const s = (ref.scores as Record<string, unknown>)[p.id];
      if (typeof s !== "number" || !Number.isFinite(s)) throw new Error(`reference score missing or not a number: ${p.id}`);
    }
  return ref;
}

export interface CopyCheckResult {
  queryId: string;
  same: boolean;
  referenceOrder: string[];
  /** Empty when the browser's scores were unusable. */
  browserOrder: string[];
}

/** SPEC-025 D7: one query passes when the browser model orders its 5 passages exactly as NCBI's model does. */
export function copyCheckQuery(q: PairsQuery, ref: ReferenceFile, browserScores: number[]): CopyCheckResult {
  const ids = q.passages.map((p) => p.id);
  const referenceOrder = orderByScore(ids, ids.map((id) => ref.scores[id]));
  let browserOrder: string[] = [];
  try {
    browserOrder = orderByScore(ids, browserScores);
  } catch {
    return { queryId: q.id, same: false, referenceOrder, browserOrder };
  }
  const same = browserOrder.every((id, i) => id === referenceOrder[i]);
  return { queryId: q.id, same, referenceOrder, browserOrder };
}

/** SPEC-025 D9: the order a label names; the texts are tied to ORDER_LABEL by tests/rank/live-record.test.ts. */
const LABELS: Record<string, RankOrder> = {
  "Order: PubMed's": "pubmed",
  [`Order: MedCPT (top ${RERANK_TOP})`]: "medcpt",
  "Order: PubMed's (MedCPT didn't load)": "pubmed-fallback",
};
export function orderFromLabel(text: string): RankOrder | null {
  return LABELS[text.trim()] ?? null;
}

/** SPEC-025 D3: the outside http(s) origins the page requested, unique and sorted; the site's own origin is left out. */
export function outsideOrigins(urls: string[], siteOrigin: string): string[] {
  const out = new Set<string>();
  for (const u of urls) {
    let url: URL;
    try {
      url = new URL(u);
    } catch {
      continue;
    }
    if ((url.protocol === "http:" || url.protocol === "https:") && url.origin !== siteOrigin) out.add(url.origin);
  }
  return [...out].sort();
}

const PROFILE_PREFIX = "papergraph-medcpt-profile";

/** MedCPT's own Chrome profile folder: MEDCPT_PROFILE_DIR, else a fixed folder under the temp dir. Not shared with the model trial. */
export function medcptProfileDir(env: string | undefined, tmp: string): string {
  return env ? env : path.join(tmp, PROFILE_PREFIX);
}

/** Refuses any folder whose name does not start with papergraph-medcpt-profile, so MEDCPT_COLD=1 can never delete `/`, home, the temp dir or another spec's cache. */
export function assertSafeProfileDir(dir: string): void {
  if (!path.basename(path.resolve(dir)).startsWith(PROFILE_PREFIX)) throw new Error(`refusing to use or delete ${dir}: the MedCPT profile folder's name must start with ${PROFILE_PREFIX}`);
}

/** SPEC-027 D4 M5: the origins the page used that are not in ALLOWED_ORIGINS (the list the content security policy reads). */
export function originsOffList(origins: string[]): string[] {
  return origins.filter((o) => !ALLOWED_ORIGINS.includes(o));
}

export interface RunRecord {
  questionId: string;
  /** ok: MedCPT reordered the top papers. fallback: the page showed PubMed's order with the fallback label.
   * malformed: the shown order dropped or invented a top paper. search_failed: no results came back. */
  status: "ok" | "fallback" | "malformed" | "search_failed";
  query: string | null;
  searchedAt: string;
  pubmedTop: string[];
  medcptOrder: string[];
  /** Scoring time after the model loaded (the label's data-rank-ms), for an ok run. */
  rankMs: number | null;
}

/** One question's result. `shown` is every card's PMID after the switch settled; its head must reorder `pubmedTop`. */
export function runRecord(input: {
  questionId: string;
  query: string | null;
  searchedAt: string;
  pubmedTop: string[];
  shown: string[];
  order: RankOrder;
  rankMs: number | null;
}): RunRecord {
  const base = { questionId: input.questionId, query: input.query, searchedAt: input.searchedAt, pubmedTop: input.pubmedTop };
  if (input.order !== "medcpt") return { ...base, status: "fallback", medcptOrder: [], rankMs: null };
  const head = input.shown.slice(0, input.pubmedTop.length);
  const sameSet = head.length === input.pubmedTop.length && new Set(head).size === head.length && head.every((p) => input.pubmedTop.includes(p));
  if (!sameSet) return { ...base, status: "malformed", medcptOrder: head, rankMs: input.rankMs };
  return { ...base, status: "ok", medcptOrder: head, rankMs: input.rankMs };
}

export function searchFailed(questionId: string, searchedAt: string): RunRecord {
  return { questionId, status: "search_failed", query: null, searchedAt, pubmedTop: [], medcptOrder: [], rankMs: null };
}

/** rank-run-<YYYY-MM-DDTHH-MM-SSZ>.json, the eval/results naming. */
export function rankRunFileName(startedAt: string): string {
  return `rank-run-${startedAt.replace(/\.\d+Z$/, "Z").replace(/:/g, "-")}.json`;
}

/** SPEC-025 A3: how long the live check waits for an order label: the ranking budget plus 60 s, so the fallback label
 * always has time to appear. */
export function rankWaitMs(budgetS: number): number {
  return (budgetS + 60) * 1000;
}

export interface BlockedRequest {
  origin: string;
  directive: string;
}

export function buildRankRun(input: {
  startedAt: string;
  model: { repo: string; revision: string; dtype: string };
  copyCheck: CopyCheckResult[];
  origins: string[];
  blocked: BlockedRequest[];
  /** Bytes of the ONNX model file downloaded (cold cache), when a response reported it. */
  modelBytes: number | null;
  /** SPEC-025 A3: the ranking budget of the build that was served (EVAL_RANK_TIMEOUT_S for the eval build). */
  rankTimeoutS: number;
  /** SPEC-027 D5: the adapter Chrome reports to the page (navigator.gpu.requestAdapter().info), not necessarily the one the worker used; null when none could be read. */
  gpuAdapter: { vendor: string; architecture: string } | null;
  /** SPEC-027 D5: the first scoring call's time in ms (download, init, warm-up and one pair). Use it for the D3 budget only when `cold` is true. */
  loadMs: number | null;
  /** True when MEDCPT_COLD=1 cleared the Chrome profile before this run. */
  cold: boolean;
  runs: RunRecord[];
}) {
  return {
    spec: "SPEC-025",
    script: "medcpt-live",
    date: input.startedAt,
    model: input.model,
    copyCheck: { pass: input.copyCheck.length > 0 && input.copyCheck.every((c) => c.same), queries: input.copyCheck },
    origins: input.origins,
    blocked: input.blocked,
    modelBytes: input.modelBytes,
    rankTimeoutS: input.rankTimeoutS,
    gpuAdapter: input.gpuAdapter,
    loadMs: input.loadMs,
    cold: input.cold,
    runs: input.runs,
  };
}
