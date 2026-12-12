// SPEC-001 R10, R20, AC15 and SPEC-025 D4, D5: reorder the first RERANK_TOP papers by a cross-encoder's scores.
// PubMed's order is the default and comes back whenever the scorer fails, is too slow or returns bad scores.
import { RERANK_TOP, rankTimeoutS } from "@/lib/config";
import type { ArticleView } from "@/lib/graph";
import type { PubmedRecord } from "@/lib/types";

/** Scores (question, paper text) pairs; higher means more relevant. Tests pass a fake, the page MedCPT. */
export type PairScorer = (query: string, texts: string[]) => Promise<number[]>;

/** Which order the results are in: PubMed's, MedCPT's, or PubMed's because MedCPT didn't load (SPEC-025 D9). */
export type RankOrder = "pubmed" | "medcpt" | "pubmed-fallback";

export interface RerankResult {
  articles: ArticleView[];
  order: RankOrder;
}

/** SPEC-025 D5: the paper's side of a pair. The title is left out when PubMed has none (the missing-title message). */
export function pairText(record: PubmedRecord): string {
  const parts = record.titleSource === "missing" ? [] : [record.title];
  for (const p of record.abstract) parts.push(p.text);
  return parts.filter(Boolean).join(" ");
}

/** SPEC-025 D5: scores are compared at 4 decimals, so tiny float differences between browsers don't reorder papers. */
const round4 = (x: number) => Math.round(x * 1e4) / 1e4;

function abortError(): DOMException {
  return new DOMException("Aborted", "AbortError");
}

/** Resolves with the scores, or with null if they don't arrive within `ms`. Rejects only on the visitor's cancel. */
function withTimeout(p: Promise<number[]>, ms: number, signal?: AbortSignal): Promise<number[] | null> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => resolve(null), ms);
    const onAbort = () => {
      clearTimeout(timer);
      reject(abortError());
    };
    signal?.addEventListener("abort", onAbort, { once: true });
    p.then(
      (scores) => resolve(scores),
      () => resolve(null),
    ).finally(() => {
      clearTimeout(timer);
      signal?.removeEventListener("abort", onAbort);
    });
  });
}

/**
 * Reorders the first `top` papers (default RERANK_TOP) by the scorer, ties kept in PubMed's order; the rest stay
 * below in PubMed's order. Any scorer failure, timeout (default rankTimeoutS(), SPEC-025 A3) or bad score list gives PubMed's
 * order with `order: "pubmed-fallback"`. A cancelled `signal` rejects with an AbortError so the caller can drop it.
 */
export async function rerankTop(
  query: string,
  articles: ArticleView[],
  scorer: PairScorer,
  opts: { top?: number; timeoutMs?: number; signal?: AbortSignal } = {},
): Promise<RerankResult> {
  if (opts.signal?.aborted) throw abortError();
  const pubmed = [...articles].sort((a, b) => a.rank - b.rank);
  if (pubmed.length === 0) return { articles: [], order: "pubmed" };
  const top = opts.top ?? RERANK_TOP;
  const head = pubmed.slice(0, top);
  const tail = pubmed.slice(top);

  let call: Promise<number[]>;
  try {
    call = scorer(query, head.map((a) => pairText(a.record)));
  } catch {
    return { articles: pubmed, order: "pubmed-fallback" };
  }
  const scores = await withTimeout(call, opts.timeoutMs ?? rankTimeoutS() * 1000, opts.signal);
  if (!scores || scores.length !== head.length || !scores.every(Number.isFinite)) {
    return { articles: pubmed, order: "pubmed-fallback" };
  }
  const order = head
    .map((a, i) => ({ a, s: round4(scores[i]) }))
    .sort((x, y) => y.s - x.s || x.a.rank - y.a.rank)
    .map((x) => x.a);
  return { articles: [...order, ...tail], order: "medcpt" };
}
