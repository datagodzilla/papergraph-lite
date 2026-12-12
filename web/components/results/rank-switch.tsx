"use client";

// SPEC-001 R10, R20 and SPEC-025 D9: the "Rank with MedCPT" switch. Absent unless medcptShown(); PubMed's order is
// the default; the scorer loads only when the switch is turned on; a failure or a stale result never hides a paper.
import * as React from "react";

import { RERANK_TOP, medcptEvalBuild, medcptLoadTimeoutMs, medcptShown } from "@/lib/config";
import type { ArticleView } from "@/lib/graph";
import { rerankTop, type PairScorer, type RankOrder } from "@/lib/rank/medcpt";
import { medcptSupported } from "@/lib/rank/medcpt-support";
import { makeSharedLoader, type ScorerLoad } from "@/lib/rank/shared-loader";

/** SPEC-025 D9: the exact label for each order. */
export const ORDER_LABEL: Record<RankOrder, string> = {
  pubmed: "Order: PubMed's",
  medcpt: `Order: MedCPT (top ${RERANK_TOP})`,
  "pubmed-fallback": "Order: PubMed's (MedCPT didn't load)",
};

/** SPEC-027 D4 (M1): how the results summary names the order in use. A fallback is PubMed's order. */
export const SUMMARY_ORDER: Record<RankOrder, string> = {
  pubmed: "PubMed order",
  "pubmed-fallback": "PubMed order",
  medcpt: `MedCPT order (top ${RERANK_TOP})`,
};

/**
 * M3 Task 4: the live spec scores the copy-check pairs (SPEC-025 D7) through this window property, with the page's
 * own model. It exists only where the switch does, so only in the MedCPT eval build.
 */
export const MEDCPT_EVAL_HOOK = "__papergraphMedcptEval";
export interface MedcptEvalHook {
  score: PairScorer;
}

/**
 * Loads the MedCPT model code, only in a build that carries it (SPEC-027 D4, M8). A dynamic import() alone keeps the
 * worker out of the page's first load but still puts it, and the ONNX runtime, in out/. So the import sits behind the
 * literal below, which next.config.ts always defines ("" unless the eval build sets "1"): the bundler folds it to a
 * constant and drops the import, and the whole worker graph, from a public build. Elsewhere it rejects at once (fail
 * closed); a public build never calls it, since no switch renders while medcptShown() is false.
 *
 * Keep the literal here, not medcptEvalBuild() or a const from config.ts, which may not fold across modules. The D9
 * decision that sets SHOW_MEDCPT = true must update this guard (tests/rank/medcpt-build-guard.test.ts trips until it
 * does).
 */
export function loadMedcptForBuild(control: Parameters<ScorerLoad>[0]): Promise<PairScorer> {
  if (process.env.NEXT_PUBLIC_TEST_MEDCPT === "1") {
    return import("@/lib/rank/medcpt-model").then((m) => m.loadMedcptScorer(undefined, undefined, control));
  }
  return Promise.reject(new Error("MedCPT is not part of this build (SPEC-027 D4 M8)"));
}

/**
 * One model per page: turning the switch on again reuses it. A failed, timed-out or crashed load is forgotten, so the
 * next try loads again (SPEC-027 D3, M7).
 */
const defaultLoad = makeSharedLoader(loadMedcptForBuild, medcptLoadTimeoutMs());

const byRank = (articles: ArticleView[]) => [...articles].sort((a, b) => a.rank - b.rank);

/**
 * Calls `render` with the papers in the order in use. With the switch hidden (every deployed build while
 * SHOW_MEDCPT is false) it adds nothing to the page and passes the papers through unchanged.
 */
export function RankedResults(props: {
  question: string;
  articles: ArticleView[];
  /** Tests pass a fake; the page loads MedCPT. */
  loadScorer?: () => Promise<PairScorer>;
  render: (articles: ArticleView[], order: RankOrder) => React.ReactNode;
}) {
  if (!medcptShown()) return <>{props.render(props.articles, "pubmed")}</>;
  return <Switchable {...props} />;
}

function Switchable({
  question,
  articles,
  loadScorer = defaultLoad,
  render,
}: {
  question: string;
  articles: ArticleView[];
  loadScorer?: () => Promise<PairScorer>;
  render: (articles: ArticleView[], order: RankOrder) => React.ReactNode;
}) {
  const [on, setOn] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  // The finished ranking as PMIDs, so new citation counts (a new array of the same papers) keep the order.
  // `ms` is the scoring time after the model loaded (SPEC-025 D4), kept for a MedCPT order only.
  const [ranked, setRanked] = React.useState<{ order: RankOrder; pmids: string[]; ms?: number; loadMs?: number } | null>(null);
  // SPEC-027 D2: null while the WebGPU check runs; the switch shows only once it is true.
  const [supported, setSupported] = React.useState<boolean | null>(null);
  const controller = React.useRef<AbortController | null>(null);

  React.useEffect(() => () => controller.current?.abort(), []);

  React.useEffect(() => {
    let live = true;
    void medcptSupported().then((ok) => {
      if (live) setSupported(ok);
    });
    return () => {
      live = false;
    };
  }, []);

  React.useEffect(() => {
    // Only the eval build, and only where the switch shows (M6).
    if (!medcptEvalBuild() || supported !== true) return;
    const w = window as unknown as Record<string, MedcptEvalHook | undefined>;
    w[MEDCPT_EVAL_HOOK] = { score: async (query, texts) => (await loadScorer())(query, texts) };
    return () => {
      delete w[MEDCPT_EVAL_HOOK];
    };
  }, [loadScorer, supported]);

  const turn = async (next: boolean) => {
    controller.current?.abort(); // a late result from an earlier turn is dropped (Review Focus 2)
    controller.current = null;
    setOn(next);
    setRanked(null);
    setBusy(false);
    if (!next) return;
    const ctl = new AbortController();
    controller.current = ctl;
    setBusy(true);
    let result: { order: RankOrder; pmids: string[]; ms?: number; loadMs?: number };
    try {
      const loadStarted = performance.now();
      const scorer = await loadScorer();
      const loadMs = Math.round(performance.now() - loadStarted);
      if (ctl.signal.aborted) return;
      const started = performance.now();
      const r = await rerankTop(question, articles, scorer, { signal: ctl.signal });
      const ms = Math.round(performance.now() - started);
      result = { order: r.order, pmids: r.articles.map((a) => a.record.pmid), ...(r.order === "medcpt" ? { ms, loadMs } : {}) };
    } catch {
      if (ctl.signal.aborted) return;
      result = { order: "pubmed-fallback", pmids: byRank(articles).map((a) => a.record.pmid) };
    }
    if (ctl.signal.aborted) return;
    setRanked(result);
    setBusy(false);
  };

  const evalBuild = medcptEvalBuild();
  const order: RankOrder = on && ranked ? ranked.order : "pubmed";
  let shown = byRank(articles);
  if (order === "medcpt" && ranked) {
    const byPmid = new Map(articles.map((a) => [a.record.pmid, a]));
    const listed = ranked.pmids.flatMap((p) => byPmid.get(p) ?? []);
    shown = [...listed, ...shown.filter((a) => !ranked.pmids.includes(a.record.pmid))];
  }

  if (supported !== true) return <>{render(byRank(articles), "pubmed")}</>;

  return (
    <>
      <div className="flex flex-wrap items-center gap-3 text-sm">
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={on} onChange={(e) => void turn(e.target.checked)} />
          Rank with MedCPT
        </label>
        <span
          data-testid="rank-order"
          data-rank-ms={evalBuild && order === "medcpt" && ranked?.ms !== undefined ? String(ranked.ms) : undefined}
          data-load-ms={evalBuild && order === "medcpt" && ranked?.loadMs !== undefined ? String(ranked.loadMs) : undefined}
        >
          {ORDER_LABEL[order]}
        </span>
        {busy ? (
          <span role="status" className="text-muted-foreground">
            Ranking with MedCPT…
          </span>
        ) : null}
      </div>
      {render(shown, order)}
    </>
  );
}
