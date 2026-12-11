import {
  MAX_QUERY_TRIES,
  MIN_RESULTS,
  NCBI_TOOL,
  RATE_PER_SECOND,
  REQUEST_TIMEOUT_S,
  RETMAX,
  RETRY_BACKOFF_MS,
} from "@/lib/config";
import { PubmedFormatError, parsePubmed } from "@/lib/pubmed/parse";
import type { PubmedRecord } from "@/lib/types";

/** The one E-utilities address the client calls. In production the fetch it is given is allowedFetch. */
const EUTILS = "https://eutils.ncbi.nlm.nih.gov/entrez/eutils";
/** Smallest gap between request starts: 1000 / 3 rounded up = 334 ms (R19). */
export const MIN_SPACING_MS = Math.ceil(1000 / RATE_PER_SECOND);
/** PMIDs per efetch call; NCBI advises at most 200 per GET. */
const EFETCH_BATCH = 200;

export type SearchResult = {
  query: string;
  translation: string;
  count: number;
  pmids: string[];
  tried: { query: string; count: number }[];
};

/** PubMed could not be reached or gave an answer the site cannot use. The page offers a retry (R20). */
export class PubmedUnavailableError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "PubmedUnavailableError";
  }
}

export interface ClientDeps {
  fetch: (url: string, init?: RequestInit) => Promise<Response>;
  now: () => number;
  sleep: (ms: number, signal?: AbortSignal) => Promise<void>;
}

/** Real clock for the browser. Tests pass a fake one. */
export const realNow = (): number => Date.now();

/** Real sleep that ends early (rejecting with AbortError) when the signal fires. */
export function realSleep(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) return reject(abortError());
    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      clearTimeout(timer);
      reject(abortError());
    };
    signal?.addEventListener("abort", onAbort, { once: true });
  });
}

function abortError(): DOMException {
  return new DOMException("The request was cancelled", "AbortError");
}

function throwIfAborted(signal?: AbortSignal): void {
  if (signal?.aborted) throw abortError();
}

function isAbort(e: unknown, signal?: AbortSignal): boolean {
  return !!signal?.aborted || (e instanceof Error && e.name === "AbortError");
}

function url(endpoint: "esearch" | "efetch", params: Record<string, string>): string {
  // tool only (SPEC-004 D1): never email or api_key.
  const q = new URLSearchParams({ ...params, tool: NCBI_TOOL });
  return `${EUTILS}/${endpoint}.fcgi?${q.toString()}`;
}

export class PubmedClient {
  private nextStart = Number.NEGATIVE_INFINITY;

  constructor(private readonly deps: ClientDeps) {}

  /** Reserve the next start time, so even simultaneous calls begin at least MIN_SPACING_MS apart. */
  private async slot(signal?: AbortSignal): Promise<void> {
    throwIfAborted(signal);
    const start = Math.max(this.deps.now(), this.nextStart);
    this.nextStart = start + MIN_SPACING_MS;
    const wait = start - this.deps.now();
    if (wait > 0) await this.deps.sleep(wait, signal);
    throwIfAborted(signal);
  }

  /** Sleep that turns an abort during the wait into AbortError. */
  private async wait(ms: number, signal?: AbortSignal): Promise<void> {
    try {
      await this.deps.sleep(ms, signal);
    } catch (e) {
      if (isAbort(e, signal)) throw abortError();
      throw e;
    }
    throwIfAborted(signal);
  }

  /**
   * One request, cut off after REQUEST_TIMEOUT_S (SPEC-005 D1). The limit covers the reply body too.
   * A timeout is PubmedUnavailableError and is not retried (D3). The caller's cancel stays AbortError (D4).
   */
  private async attempt(target: string, signal?: AbortSignal): Promise<{ status: number; body: string }> {
    const ctl = new AbortController();
    const onCallerAbort = () => ctl.abort();
    signal?.addEventListener("abort", onCallerAbort, { once: true });
    if (signal?.aborted) ctl.abort();
    let timedOut = false;
    let finished = false;
    // The limit uses the injected sleep, so tests can drive it with a virtual clock.
    this.deps.sleep(REQUEST_TIMEOUT_S * 1000, ctl.signal).then(
      () => {
        if (!finished) {
          timedOut = true;
          ctl.abort();
        }
      },
      () => undefined,
    );
    const cancelled = new Promise<never>((_, reject) => {
      ctl.signal.addEventListener("abort", () => reject(abortError()), { once: true });
      if (ctl.signal.aborted) reject(abortError());
    });
    try {
      const work = (async () => {
        const res = await this.deps.fetch(target, { signal: ctl.signal });
        return { status: res.status, body: res.status === 200 || res.ok ? await res.text() : "" };
      })();
      work.catch(() => undefined); // the race below reports the outcome
      return await Promise.race([work, cancelled]);
    } catch (e) {
      if (signal?.aborted) throw abortError();
      if (timedOut) throw new PubmedUnavailableError("PubMed did not answer in time");
      if (isAbort(e, ctl.signal)) throw abortError();
      throw new PubmedUnavailableError("PubMed could not be reached");
    } finally {
      finished = true;
      signal?.removeEventListener("abort", onCallerAbort);
      ctl.abort(); // frees the timer
    }
  }

  /**
   * GET with the rate limit, the time limit, and one retry after a 429 (R19), made after RETRY_BACKOFF_MS
   * and through the limiter again (SPEC-005 D2). Any other failure is PubmedUnavailableError.
   */
  private async get(target: string, signal?: AbortSignal): Promise<string> {
    for (let attempt = 0; attempt < 2; attempt++) {
      await this.slot(signal);
      const { status, body } = await this.attempt(target, signal);
      if (status === 429 && attempt === 0) {
        await this.wait(RETRY_BACKOFF_MS, signal);
        continue;
      }
      if (status < 200 || status >= 300) {
        throw new PubmedUnavailableError(
          status === 429 ? "PubMed is busy: too many requests" : `PubMed answered with status ${status}`,
        );
      }
      return body;
    }
    throw new PubmedUnavailableError("PubMed is busy: too many requests");
  }

  private async esearch(query: string, signal?: AbortSignal) {
    const text = await this.get(
      url("esearch", { db: "pubmed", term: query, retmax: String(RETMAX), sort: "relevance", retmode: "json" }),
      signal,
    );
    let data: unknown;
    try {
      data = JSON.parse(text);
    } catch {
      throw new PubmedUnavailableError("PubMed sent a reply the site cannot read");
    }
    const top = (data ?? {}) as Record<string, unknown>;
    const result = top.esearchresult as Record<string, unknown> | undefined;
    if (top.error || !result || typeof result !== "object" || result.ERROR) {
      throw new PubmedUnavailableError("PubMed reported an error");
    }
    const ids = result.idlist;
    const count = Number(result.count);
    if (!Array.isArray(ids) || !ids.every((i) => typeof i === "string") || !Number.isFinite(count)) {
      throw new PubmedUnavailableError("PubMed sent a reply the site cannot read");
    }
    const translation = typeof result.querytranslation === "string" ? result.querytranslation : "";
    return { count, pmids: ids as string[], translation };
  }

  /** One esearch with a ready-made term, sent as given (no query rules). Returns the PMIDs found (SPEC-010 D2). */
  async searchTerm(term: string, signal?: AbortSignal): Promise<string[]> {
    return (await this.esearch(term, signal)).pmids;
  }

  /**
   * Search with the fixed queries in order, at most MAX_QUERY_TRIES. Stop at the first with MIN_RESULTS or more
   * (1, SPEC-024 A1). Otherwise keep the search with the most results; a tie keeps the earlier one, which has more
   * terms.
   */
  async search(queries: string[], signal?: AbortSignal): Promise<SearchResult> {
    const list = queries.filter((q) => q.trim().length > 0).slice(0, MAX_QUERY_TRIES);
    const out: SearchResult = { query: "", translation: "", count: 0, pmids: [], tried: [] };
    let bestCount = -1;
    for (const query of list) {
      const r = await this.esearch(query, signal);
      out.tried.push({ query, count: r.count });
      if (r.count > bestCount) {
        bestCount = r.count;
        Object.assign(out, { query, translation: r.translation, count: r.count, pmids: r.pmids });
      }
      if (r.count >= MIN_RESULTS) break;
    }
    return out;
  }

  /** Fetch records for the PMIDs, returned in the order given. PMIDs PubMed did not return are skipped. */
  async fetchRecords(pmids: string[], signal?: AbortSignal): Promise<PubmedRecord[]> {
    const wanted = [...new Set(pmids)];
    const found = new Map<string, PubmedRecord>();
    for (let i = 0; i < wanted.length; i += EFETCH_BATCH) {
      const batch = wanted.slice(i, i + EFETCH_BATCH);
      const xml = await this.get(url("efetch", { db: "pubmed", id: batch.join(","), retmode: "xml" }), signal);
      let records: PubmedRecord[];
      try {
        records = parsePubmed(xml);
      } catch (e) {
        if (e instanceof PubmedFormatError) throw new PubmedUnavailableError(e.message);
        throw new PubmedUnavailableError("PubMed sent a reply the site cannot read");
      }
      for (const r of records) found.set(r.pmid, r);
    }
    return wanted.flatMap((id) => {
      const r = found.get(id);
      return r ? [r] : [];
    });
  }
}
