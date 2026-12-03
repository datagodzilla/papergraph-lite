import { REQUEST_TIMEOUT_S } from "@/lib/config";
import type { ArticleView } from "@/lib/graph";
import { allowedFetch } from "@/lib/net";
import { realSleep } from "@/lib/pubmed/client";

/** iCite's public API: GET /api/pubs?pmids=1,2,3&fl=pmid,citation_count -> { data: [{ pmid, citation_count }] }. */
const ICITE = "https://icite.od.nih.gov/api/pubs";

export interface ICiteDeps {
  fetch: (url: string, init?: RequestInit) => Promise<Response>;
  sleep: (ms: number, signal?: AbortSignal) => Promise<void>;
}

const REAL_DEPS: ICiteDeps = { fetch: allowedFetch, sleep: realSleep };

/** One request: the limit covers the reply body, so a body that never arrives also ends. */
async function requestJson(url: string, deps: ICiteDeps, signal?: AbortSignal): Promise<unknown> {
  const ctl = new AbortController();
  const onCallerAbort = () => ctl.abort();
  signal?.addEventListener("abort", onCallerAbort, { once: true });
  if (signal?.aborted) ctl.abort();
  let finished = false;
  deps.sleep(REQUEST_TIMEOUT_S * 1000, ctl.signal).then(
    () => {
      if (!finished) ctl.abort();
    },
    () => undefined,
  );
  const cancelled = new Promise<never>((_, reject) => {
    const fail = () => reject(new DOMException("The request was cancelled", "AbortError"));
    ctl.signal.addEventListener("abort", fail, { once: true });
    if (ctl.signal.aborted) fail();
  });
  try {
    const work = (async () => {
      const res = await deps.fetch(url, { signal: ctl.signal });
      if (!res.ok) throw new Error(`iCite answered with status ${res.status}`);
      return res.json() as Promise<unknown>;
    })();
    work.catch(() => undefined); // the race below reports the outcome
    return await Promise.race([work, cancelled]);
  } finally {
    finished = true;
    signal?.removeEventListener("abort", onCallerAbort);
    ctl.abort(); // frees the timer
  }
}

/**
 * Citation counts from NIH iCite, keyed by PMID. Any failure (time limit, network, status, odd reply,
 * or a cancel) gives an empty map, so the page shows "Not available" and keeps its results (R20).
 */
export async function citationCounts(
  pmids: string[],
  signal?: AbortSignal,
  deps: ICiteDeps = REAL_DEPS,
): Promise<Map<string, number>> {
  const counts = new Map<string, number>();
  const ids = [...new Set(pmids.filter((p) => /^\d+$/.test(p)))];
  if (ids.length === 0) return counts;
  try {
    const body = await requestJson(`${ICITE}?pmids=${ids.join(",")}&fl=pmid,citation_count`, deps, signal);
    const data = (body as { data?: unknown } | null)?.data;
    if (!Array.isArray(data)) return counts;
    for (const row of data) {
      const r = row as { pmid?: unknown; citation_count?: unknown } | null;
      if (
        r &&
        typeof r.pmid === "number" &&
        Number.isInteger(r.pmid) &&
        typeof r.citation_count === "number" &&
        Number.isInteger(r.citation_count) &&
        r.citation_count >= 0
      ) {
        counts.set(String(r.pmid), r.citation_count);
      }
    }
    return counts;
  } catch {
    return new Map();
  }
}

/** New views with `citations` filled in. A PMID with no count stays null; a count of 0 stays 0. */
export function addCitations(articles: ArticleView[], counts: Map<string, number>): ArticleView[] {
  return articles.map((a) => ({ ...a, citations: counts.get(a.record.pmid) ?? null }));
}
