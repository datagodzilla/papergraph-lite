import * as React from "react";

import { sharedModel } from "@/lib/answer/shared-model";
import type { Metric } from "@/lib/evidence/metrics";
import { labelMetrics } from "@/lib/evidence/label-metrics";
import type { ArticleView } from "@/lib/graph";

export type PaperLabelState = "waiting" | "labelled" | "failed";
export type PageMetrics = { byPmid: Map<string, Metric[]>; state: Map<string, PaperLabelState> };

const NONE: PageMetrics = { byPmid: new Map(), state: new Map() };

/**
 * SPEC-031 D4, D10: the metrics of the papers on the visible page, from the browser model's labels, keyed by PMID.
 * One paper at a time, in page order; the maps grow as each paper finishes. `byPmid` has an entry only for a paper with
 * metrics. `state` says where each paper is: "waiting" until its turn is done, "labelled" for outcome labelled or
 * no_candidates, "failed" for timeout, error or unreadable (shown as such, never as "not stated"). Nothing is kept: coming back to a page labels it again. The run is keyed by the
 * page's PMIDs in order; a new key aborts the old run, which then writes nothing, and starts with an empty map.
 * With `show`, `ready` and `timeoutS` not all set (switch off, model not loaded, no budget) both maps are empty and the
 * model is never called.
 */
export function usePageMetrics(
  pageArticles: ArticleView[],
  opts: { ready: boolean; timeoutS: number | null; show: boolean },
): PageMetrics {
  const { ready, timeoutS, show } = opts;
  const key = pageArticles.map((a) => a.record.pmid).join(",");
  const [state, setState] = React.useState<{ key: string; map: PageMetrics }>({ key: "", map: NONE });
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
    const states = new Map<string, PaperLabelState>(latest.current.map((a) => [a.record.pmid, "waiting"]));
    setState({ key, map: { byPmid: new Map(done), state: new Map(states) } });
    void (async () => {
      const model = sharedModel();
      for (const a of latest.current) {
        if (ctl.signal.aborted) return;
        const outcome = await labelMetrics(a.sentences, model, { timeoutS: budget, signal: ctl.signal });
        if (ctl.signal.aborted) return; // a result for a page that is no longer shown is dropped
        const ok = outcome.status === "labelled" || outcome.status === "no_candidates";
        states.set(a.record.pmid, ok ? "labelled" : "failed");
        if (outcome.status === "labelled" && outcome.metrics.length > 0) done.set(a.record.pmid, outcome.metrics);
        setState({ key, map: { byPmid: new Map(done), state: new Map(states) } });
      }
    })();
    return () => {
      ctl.abort();
      setState({ key: "", map: NONE }); // forget this run's map, so returning to this key starts empty
    };
  }, [key, active, timeoutS]);

  return active && state.key === key ? state.map : NONE;
}
