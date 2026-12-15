import * as React from "react";

import { sharedModel } from "@/lib/answer/shared-model";
import type { Metric } from "@/lib/evidence/metrics";
import { labelMetrics } from "@/lib/evidence/label-metrics";
import type { ArticleView } from "@/lib/graph";

const NONE: Map<string, Metric[]> = new Map();

/**
 * SPEC-031 D4, D10: the metrics of the papers on the visible page, from the browser model's labels, keyed by PMID.
 * One paper at a time, in page order; the map grows as each paper finishes. A paper whose labelling did not finish
 * with status "labelled" gets no entry. Nothing is kept: coming back to a page labels it again. The run is keyed by the
 * page's PMIDs in order; a new key aborts the old run, which then writes nothing, and starts with an empty map.
 * With `show`, `ready` and `timeoutS` not all set (switch off, model not loaded, no budget) the map is empty and the
 * model is never called.
 */
export function usePageMetrics(
  pageArticles: ArticleView[],
  opts: { ready: boolean; timeoutS: number | null; show: boolean },
): Map<string, Metric[]> {
  const { ready, timeoutS, show } = opts;
  const key = pageArticles.map((a) => a.record.pmid).join(",");
  const [state, setState] = React.useState<{ key: string; map: Map<string, Metric[]> }>({ key: "", map: NONE });
  // The newest articles, read when a run starts. Only a change of key starts a run; a new array with the same
  // PMIDs (citation counts arriving) must not restart it.
  const latest = React.useRef(pageArticles);
  React.useEffect(() => {
    latest.current = pageArticles;
  });

  const active = show && ready && timeoutS !== null;
  React.useEffect(() => {
    if (!active || timeoutS === null) return;
    const budget = timeoutS;
    const ctl = new AbortController();
    const done = new Map<string, Metric[]>();
    void (async () => {
      const model = sharedModel();
      for (const a of latest.current) {
        if (ctl.signal.aborted) return;
        const outcome = await labelMetrics(a.sentences, model, { timeoutS: budget, signal: ctl.signal });
        if (ctl.signal.aborted) return; // a result for a page that is no longer shown is dropped
        if (outcome.status !== "labelled") continue;
        done.set(a.record.pmid, outcome.metrics);
        setState({ key, map: new Map(done) });
      }
    })();
    return () => {
      ctl.abort();
      setState({ key: "", map: NONE }); // forget this run's map, so returning to this key starts empty
    };
  }, [key, active, timeoutS]);

  return active && state.key === key ? state.map : NONE;
}
