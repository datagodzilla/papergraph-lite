// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { MAX_QUERY_TRIES, MIN_RESULTS, NCBI_TOOL, REQUEST_TIMEOUT_S, RETMAX, RETRY_BACKOFF_MS } from "@/lib/config";
import { PubmedClient, PubmedUnavailableError } from "@/lib/pubmed/client";

const EFETCH_XML = readFileSync(join(process.cwd(), "tests", "fixtures", "pubmed_efetch.xml"), "utf8");
const BASE = "https://eutils.ncbi.nlm.nih.gov/entrez/eutils/";

type Call = { url: string; at: number };
type Responder = (call: Call, n: number) => Response | Promise<Response>;

/**
 * A virtual clock plus a fake fetch that logs every call. sleep() parks a timer; run() advances the
 * clock to the next timer whenever the code under test is waiting, so sleeps take no real time.
 */
function harness(responder: Responder, onSleep?: (ms: number) => void) {
  let t = 1_000_000;
  const t0 = t;
  const calls: Call[] = [];
  const timers: { at: number; wake: () => void }[] = [];
  const raw = new PubmedClient({
    fetch: async (url) => {
      const call = { url, at: t };
      calls.push(call);
      return responder(call, calls.length);
    },
    now: () => t,
    sleep: (ms) =>
      new Promise<void>((wake) => {
        timers.push({ at: t + ms, wake });
        onSleep?.(ms);
      }),
  });
  async function run<T>(p: Promise<T>): Promise<T> {
    let settled: { v: T } | { e: unknown } | undefined;
    p.then(
      (v) => (settled = { v }),
      (e) => (settled = { e }),
    );
    while (!settled) {
      await new Promise((r) => setImmediate(r));
      if (settled) break;
      timers.sort((a, b) => a.at - b.at);
      const next = timers.shift();
      if (next) {
        t = Math.max(t, next.at);
        next.wake();
      }
    }
    if ("e" in settled) throw settled.e;
    return settled.v;
  }
  const client = {
    search: (q: string[], signal?: AbortSignal) => run(raw.search(q, signal)),
    fetchRecords: (ids: string[], signal?: AbortSignal) => run(raw.fetchRecords(ids, signal)),
  };
  return { client, raw, run, calls, elapsed: () => t - t0 };
}

function esearch(count: number, ids: string[] = [], translation: string | null = "t[All Fields]"): Response {
  const esearchresult: Record<string, unknown> = { count: String(count), idlist: ids };
  if (translation !== null) esearchresult.querytranslation = translation;
  return new Response(JSON.stringify({ esearchresult }), { status: 200 });
}

const xmlResponse = (xml = EFETCH_XML) => new Response(xml, { status: 200 });
const params = (url: string) => new URL(url).searchParams;

describe("rate limit and retry (AC5, R19)", () => {
  it("starts four simultaneous requests at least 334 ms apart", async () => {
    const { raw, run, calls } = harness(() => xmlResponse());
    await run(Promise.all([1, 2, 3, 4].map((i) => raw.fetchRecords([`9000000${i}`]))));
    expect(calls).toHaveLength(4);
    for (let i = 1; i < calls.length; i++) {
      expect(calls[i].at - calls[i - 1].at).toBeGreaterThanOrEqual(334);
    }
  });

  it("retries one 429 through the same limiter and then succeeds", async () => {
    const { client, calls } = harness((_c, n) => (n === 1 ? new Response("", { status: 429 }) : xmlResponse()));
    const recs = await client.fetchRecords(["90000001"]);
    expect(recs.map((r) => r.pmid)).toEqual(["90000001"]);
    expect(calls).toHaveLength(2);
    expect(calls[1].at - calls[0].at).toBeGreaterThanOrEqual(334);
  });

  it("gives PubmedUnavailableError after a second 429, with exactly two requests", async () => {
    const { client, calls } = harness(() => new Response("", { status: 429 }));
    await expect(client.fetchRecords(["90000001"])).rejects.toBeInstanceOf(PubmedUnavailableError);
    expect(calls).toHaveLength(2);
  });

  it("gives PubmedUnavailableError for a 500, without retrying", async () => {
    const { client, calls } = harness(() => new Response("", { status: 500 }));
    await expect(client.search(["sepsis"])).rejects.toBeInstanceOf(PubmedUnavailableError);
    expect(calls).toHaveLength(1);
  });

  it("gives PubmedUnavailableError when the request itself fails", async () => {
    const { client } = harness(() => {
      throw new TypeError("Failed to fetch");
    });
    await expect(client.search(["sepsis"])).rejects.toBeInstanceOf(PubmedUnavailableError);
  });

  it("stops a pending retry when the request is cancelled", async () => {
    const ctl = new AbortController();
    const { client, calls } = harness(() => {
      ctl.abort();
      return new Response("", { status: 429 });
    });
    await expect(client.search(["sepsis"], ctl.signal)).rejects.toMatchObject({ name: "AbortError" });
    expect(calls).toHaveLength(1);
  });

  it("sends nothing when the signal is already cancelled", async () => {
    const ctl = new AbortController();
    ctl.abort();
    const { client, calls } = harness(() => esearch(5));
    await expect(client.search(["sepsis"], ctl.signal)).rejects.toMatchObject({ name: "AbortError" });
    expect(calls).toHaveLength(0);
  });
});

describe("search fallbacks (R1)", () => {
  // SPEC-024 A1 changed SPEC-001's MIN_RESULTS from 10 to 1, and with it the expected values below.
  it("MIN_RESULTS is 1 (SPEC-024 A1)", () => {
    expect(MIN_RESULTS).toBe(1);
  });

  it("stops at the first query that finds a paper, even one (1, 11, 154)", async () => {
    const counts = [1, 11, 154];
    const { client, calls } = harness((_c, n) => esearch(counts[n - 1], [`p${n}a`, `p${n}b`]));
    const r = await client.search(["a b c", "a b", "a"]);
    expect(calls).toHaveLength(1);
    expect(r.query).toBe("a b c");
    expect(r.count).toBe(1);
    expect(r.pmids).toEqual(["p1a", "p1b"]);
    expect(r.tried).toEqual([{ query: "a b c", count: 1 }]);
  });

  it("falls back past queries that find nothing (0, 0, 5)", async () => {
    const counts = [0, 0, 5];
    const { client, calls } = harness((_c, n) => esearch(counts[n - 1], n === 3 ? ["q3"] : []));
    const r = await client.search(["a b c", "a b", "a"]);
    expect(calls).toHaveLength(3);
    expect(r.query).toBe("a");
    expect(r.count).toBe(5);
    expect(r.pmids).toEqual(["q3"]);
    expect(r.tried.map((t) => t.count)).toEqual([0, 0, 5]);
  });

  it("keeps the first query, after trying all three, when none finds a paper", async () => {
    const { client, calls } = harness(() => esearch(0));
    const r = await client.search(["a b c", "a b", "a"]);
    expect(calls).toHaveLength(3);
    expect(r.query).toBe("a b c");
    expect(r.count).toBe(0);
  });

  it("tries at most MAX_QUERY_TRIES queries", async () => {
    const { client, calls } = harness(() => esearch(0));
    await client.search(["a", "b", "c", "d", "e"]);
    expect(calls).toHaveLength(MAX_QUERY_TRIES);
  });

  it("returns the reply's querytranslation, or an empty string when it is missing", async () => {
    const withT = await harness(() => esearch(20, ["1"], "heart failure[MeSH Terms]")).client.search(["heart failure"]);
    expect(withT.translation).toBe("heart failure[MeSH Terms]");
    const without = await harness(() => esearch(20, ["1"], null)).client.search(["heart failure"]);
    expect(without.translation).toBe("");
  });

  it("sends nothing for an empty list of queries", async () => {
    const { client, calls } = harness(() => esearch(1));
    const r = await client.search([]);
    expect(calls).toHaveLength(0);
    expect(r).toEqual({ query: "", translation: "", count: 0, pmids: [], tried: [] });
  });

  it("treats an error inside a 200 reply as unavailable, not as an empty result", async () => {
    for (const body of [
      JSON.stringify({ esearchresult: { ERROR: "Invalid db name" } }),
      JSON.stringify({ error: "API rate limit exceeded" }),
      JSON.stringify({ header: {} }),
      "<html>Error</html>",
    ]) {
      const { client } = harness(() => new Response(body, { status: 200 }));
      await expect(client.search(["sepsis"])).rejects.toBeInstanceOf(PubmedUnavailableError);
    }
  });
});

describe("fetchRecords", () => {
  it("returns records in the order of the PMIDs it was given, not the XML order", async () => {
    const { client } = harness(() => xmlResponse());
    const recs = await client.fetchRecords(["90000003", "90000001", "90000010"]);
    expect(recs.map((r) => r.pmid)).toEqual(["90000003", "90000001", "90000010"]);
  });

  it("skips PMIDs that PubMed did not return", async () => {
    const { client } = harness(() => xmlResponse());
    const recs = await client.fetchRecords(["90000002", "99999999"]);
    expect(recs.map((r) => r.pmid)).toEqual(["90000002"]);
  });

  it("sends nothing for an empty list of PMIDs", async () => {
    const { client, calls } = harness(() => xmlResponse());
    expect(await client.fetchRecords([])).toEqual([]);
    expect(calls).toHaveLength(0);
  });

  it("gives PubmedUnavailableError for a 200 reply that is not a PubmedArticleSet", async () => {
    const { client } = harness(() => new Response("<html>Error</html>", { status: 200 }));
    await expect(client.fetchRecords(["90000001"])).rejects.toBeInstanceOf(PubmedUnavailableError);
  });

  it("gives PubmedUnavailableError for malformed XML", async () => {
    const { client } = harness(() => new Response("<PubmedArticleSet><PubmedArticle>", { status: 200 }));
    await expect(client.fetchRecords(["90000001"])).rejects.toBeInstanceOf(PubmedUnavailableError);
  });
});

describe("request shape and NCBI policy (AC19, SPEC-004 D1)", () => {
  it("builds esearch URLs with sort, retmax, retmode and the tool name", async () => {
    const { client, calls } = harness(() => esearch(3, ["1"]));
    await client.search(["heart failure readmission"]);
    const u = new URL(calls[0].url);
    expect(u.origin + u.pathname).toBe(`${BASE}esearch.fcgi`);
    const p = u.searchParams;
    expect(p.get("db")).toBe("pubmed");
    expect(p.get("term")).toBe("heart failure readmission");
    expect(p.get("sort")).toBe("relevance");
    expect(p.get("retmax")).toBe(String(RETMAX));
    expect(p.get("retmode")).toBe("json");
    expect(p.get("tool")).toBe("papergraph-lite");
    expect(NCBI_TOOL).toBe("papergraph-lite");
  });

  it("builds efetch URLs with the PMIDs, XML mode and the tool name", async () => {
    const { client, calls } = harness(() => xmlResponse());
    await client.fetchRecords(["90000001", "90000002"]);
    const u = new URL(calls[0].url);
    expect(u.origin + u.pathname).toBe(`${BASE}efetch.fcgi`);
    expect(u.searchParams.get("db")).toBe("pubmed");
    expect(u.searchParams.get("id")).toBe("90000001,90000002");
    expect(u.searchParams.get("retmode")).toBe("xml");
  });

  it("puts tool=papergraph-lite on every URL, retries included, and never email or api_key", async () => {
    const seen: string[] = [];
    // esearch: 429 then ok (retry), efetch: 429 then ok (retry).
    let esearchN = 0;
    let efetchN = 0;
    const { client, calls } = harness((c) => {
      if (c.url.includes("esearch")) return ++esearchN === 1 ? new Response("", { status: 429 }) : esearch(20, ["90000001"]);
      return ++efetchN === 1 ? new Response("", { status: 429 }) : xmlResponse();
    });
    await client.search(["heart failure"]);
    await client.fetchRecords(["90000001"]);
    for (const c of calls) seen.push(c.url);
    expect(seen).toHaveLength(4);
    for (const url of seen) {
      const p = params(url);
      expect(p.get("tool")).toBe("papergraph-lite");
      expect(p.has("email")).toBe(false);
      expect(p.has("api_key")).toBe(false);
      expect(url.startsWith("https://eutils.ncbi.nlm.nih.gov/")).toBe(true);
    }
  });
});

describe("time limit and backoff (SPEC-005)", () => {
  const hang = () => new Promise<Response>(() => {});

  it("AC22: a request that never answers ends after REQUEST_TIMEOUT_S with PubmedUnavailableError, no retry", async () => {
    const { client, calls, elapsed } = harness(hang);
    await expect(client.search(["sepsis"])).rejects.toBeInstanceOf(PubmedUnavailableError);
    expect(calls).toHaveLength(1);
    expect(elapsed()).toBe(REQUEST_TIMEOUT_S * 1000);
  });

  it("AC22: efetch has the same time limit", async () => {
    const { client, calls } = harness(hang);
    await expect(client.fetchRecords(["90000001"])).rejects.toBeInstanceOf(PubmedUnavailableError);
    expect(calls).toHaveLength(1);
  });

  it("AC22: a reply whose body never arrives also times out", async () => {
    const stuck = () =>
      ({ ok: true, status: 200, text: hang, json: hang }) as unknown as Response;
    const { client } = harness(stuck);
    await expect(client.search(["sepsis"])).rejects.toBeInstanceOf(PubmedUnavailableError);
  });

  it("AC22: the retry after a 429 has its own time limit", async () => {
    const { client, calls } = harness((_c, n) => (n === 1 ? new Response("", { status: 429 }) : hang()));
    await expect(client.fetchRecords(["90000001"])).rejects.toBeInstanceOf(PubmedUnavailableError);
    expect(calls).toHaveLength(2);
  });

  it("AC22: a fast reply is not cut short", async () => {
    const { client, elapsed } = harness(() => esearch(20, ["1"]));
    const r = await client.search(["sepsis"]);
    expect(r.pmids).toEqual(["1"]);
    expect(elapsed()).toBeLessThan(REQUEST_TIMEOUT_S * 1000);
  });

  it("AC23: the retry starts no sooner than RETRY_BACKOFF_MS after the 429", async () => {
    const { client, calls } = harness((_c, n) => (n === 1 ? new Response("", { status: 429 }) : xmlResponse()));
    await client.fetchRecords(["90000001"]);
    expect(calls).toHaveLength(2);
    expect(calls[1].at - calls[0].at).toBeGreaterThanOrEqual(RETRY_BACKOFF_MS);
  });

  it("AC23: a second 429 gives PubmedUnavailableError after exactly two requests", async () => {
    const { client, calls } = harness(() => new Response("", { status: 429 }));
    await expect(client.search(["sepsis"])).rejects.toBeInstanceOf(PubmedUnavailableError);
    expect(calls).toHaveLength(2);
    expect(calls[1].at - calls[0].at).toBeGreaterThanOrEqual(RETRY_BACKOFF_MS);
  });

  it("AC24: a cancel during a request is an AbortError, not PubmedUnavailableError", async () => {
    const ctl = new AbortController();
    const { client, calls } = harness(() => {
      ctl.abort();
      return hang();
    });
    const err = await client.search(["sepsis"], ctl.signal).catch((e: unknown) => e);
    expect(err).not.toBeInstanceOf(PubmedUnavailableError);
    expect(err).toMatchObject({ name: "AbortError" });
    expect(calls).toHaveLength(1);
  });

  it("AC24: a cancel during the backoff wait is an AbortError and sends no retry", async () => {
    const ctl = new AbortController();
    const { client, calls } = harness(
      () => new Response("", { status: 429 }),
      (ms) => {
        if (ms === RETRY_BACKOFF_MS) ctl.abort();
      },
    );
    const err = await client.search(["sepsis"], ctl.signal).catch((e: unknown) => e);
    expect(err).not.toBeInstanceOf(PubmedUnavailableError);
    expect(err).toMatchObject({ name: "AbortError" });
    expect(calls).toHaveLength(1);
  });

  it("AC24: a cancel during a rate-limiter wait is an AbortError and sends nothing for that call", async () => {
    const ctl = new AbortController();
    const { raw, run, calls } = harness(
      () => xmlResponse(),
      (ms) => {
        if (ms > 0 && ms < RETRY_BACKOFF_MS) ctl.abort();
      },
    );
    const [first, second] = await run(
      Promise.allSettled([raw.fetchRecords(["90000001"]), raw.fetchRecords(["90000002"], ctl.signal)]),
    );
    expect(first.status).toBe("fulfilled");
    expect(second.status).toBe("rejected");
    const reason = (second as PromiseRejectedResult).reason;
    expect(reason).not.toBeInstanceOf(PubmedUnavailableError);
    expect(reason).toMatchObject({ name: "AbortError" });
    expect(calls).toHaveLength(1);
  });
});

describe("PubmedClient.searchTerm (SPEC-010 D2)", () => {
  it("sends the term as given, with tool and no other search rewriting, and returns the PMIDs", async () => {
    const h = harness(() => esearch(2, ["11", "22"]));
    const term = "(11[uid] OR 22[uid]) AND hasabstract";
    const pmids = await h.run(h.raw.searchTerm(term));
    expect(pmids).toEqual(["11", "22"]);
    expect(h.calls).toHaveLength(1);
    const p = params(h.calls[0].url);
    expect(h.calls[0].url.startsWith(`${BASE}esearch.fcgi`)).toBe(true);
    expect(p.get("term")).toBe(term);
    expect(p.get("tool")).toBe(NCBI_TOOL);
    expect(p.get("db")).toBe("pubmed");
  });

  it("reports an outage as PubmedUnavailableError", async () => {
    const h = harness(() => new Response("", { status: 500 }));
    await expect(h.run(h.raw.searchTerm("x"))).rejects.toBeInstanceOf(PubmedUnavailableError);
  });
});
