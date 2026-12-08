import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { runSearch } from "@/lib/graph";
import { PubmedUnavailableError, type SearchResult } from "@/lib/pubmed/client";
import { buildQueries } from "@/lib/pubmed/query";
import { REFUSAL_MESSAGE } from "@/lib/guards/scope";
import type { PubmedRecord } from "@/lib/types";

function record(pmid: string, abstract: string, extra: Partial<PubmedRecord> = {}): PubmedRecord {
  return {
    pmid,
    title: `Synthetic title ${pmid}`,
    abstract: abstract ? [{ label: null, text: abstract }] : [],
    mesh: [],
    keywords: [],
    articleTypes: [],
    journal: "Synthetic Journal",
    year: 2024,
    retracted: false,
    titleSource: "article",
    ...extra,
  };
}

const SYNTH: PubmedRecord[] = [
  record("30", "Asthma readmission was studied in 1200 patients. AUC was 0.71 (95% CI 0.69-0.73)."),
  record("10", "Nothing here matches. Still nothing.", { articleTypes: ["Randomized Controlled Trial"] }),
  record("20", "", { retracted: true, year: null }),
];

/** A fake client that logs every call and never touches the network. */
function fakeClient(opts: {
  pmids?: string[];
  records?: PubmedRecord[];
  searchError?: Error;
  fetchError?: Error;
} = {}) {
  const calls = { search: [] as string[][], fetch: [] as string[][] };
  const pmids = opts.pmids ?? ["30", "10", "20"];
  const client = {
    async search(queries: string[]): Promise<SearchResult> {
      calls.search.push(queries);
      if (opts.searchError) throw opts.searchError;
      return {
        query: queries[0] ?? "",
        translation: '"asthma"[MeSH Terms]',
        count: pmids.length,
        pmids,
        tried: [{ query: queries[0] ?? "", count: pmids.length }],
      };
    },
    async fetchRecords(ids: string[]): Promise<PubmedRecord[]> {
      calls.fetch.push(ids);
      if (opts.fetchError) throw opts.fetchError;
      const all = opts.records ?? SYNTH;
      return ids.flatMap((id) => all.filter((r) => r.pmid === id));
    },
  };
  return { client, calls };
}

describe("runSearch: stops before anything is sent", () => {
  it("stops an empty question", async () => {
    const { client, calls } = fakeClient();
    const out = await runSearch({ question: "   " }, { client });
    expect(out).toMatchObject({ status: "stopped", reason: "empty" });
    expect(calls.search).toHaveLength(0);
    expect(calls.fetch).toHaveLength(0);
  });

  it("stops a question that carries an identifier", async () => {
    const { client, calls } = fakeClient();
    const question = "readmission for MRN 12345678";
    const out = await runSearch({ question }, { client });
    expect(out).toMatchObject({ status: "stopped", reason: "phi" });
    if (out.status === "stopped") expect(out.message).not.toContain("12345678");
    expect(calls.search).toHaveLength(0);
  });

  it("stops a question that asks for advice about a patient", async () => {
    const { client, calls } = fakeClient();
    const out = await runSearch({ question: "What dose should I give my patient?" }, { client });
    expect(out).toMatchObject({ status: "stopped", reason: "scope", message: REFUSAL_MESSAGE });
    expect(calls.search).toHaveLength(0);
  });

  it("stops a question with no search topic and makes no client call", async () => {
    const { client, calls } = fakeClient();
    expect(buildQueries("what is the best of the")).toEqual([]);
    const out = await runSearch({ question: "what is the best of the" }, { client });
    expect(out).toMatchObject({ status: "stopped", reason: "no_topic" });
    if (out.status === "stopped") {
      expect(out.message.length).toBeGreaterThan(0);
      expect(out.message).not.toMatch(/synthetic/i);
      expect(out.message).not.toContain("best");
    }
    expect(calls.search).toHaveLength(0);
    expect(calls.fetch).toHaveLength(0);
  });
});

describe("runSearch: edited query", () => {
  it("sends an edited query exactly as written: one search, no fallbacks", async () => {
    const { client, calls } = fakeClient();
    const query = 'asthma[tiab] AND "readmission"[tiab] NOT children';
    const out = await runSearch({ question: "asthma readmission", query }, { client });
    expect(out.status).toBe("ok");
    expect(calls.search).toEqual([[query]]);
  });

  it("sends an edited query longer than 6 words exactly as written (SPEC-007 D4)", async () => {
    const { client, calls } = fakeClient();
    const query = "one two three four five six seven eight nine ten";
    const out = await runSearch({ question: "asthma readmission", query }, { client });
    expect(out.status).toBe("ok");
    expect(calls.search).toEqual([[query]]);
  });

  it("runs the guards on the edited query too", async () => {
    const a = fakeClient();
    const phi = await runSearch({ question: "asthma readmission", query: "asthma 123-45-6789" }, { client: a.client });
    expect(phi).toMatchObject({ status: "stopped", reason: "phi" });
    expect(a.calls.search).toHaveLength(0);

    const b = fakeClient();
    const scope = await runSearch(
      { question: "asthma readmission", query: "what should I prescribe" },
      { client: b.client },
    );
    expect(scope).toMatchObject({ status: "stopped", reason: "scope" });
    expect(b.calls.search).toHaveLength(0);

    const c = fakeClient();
    const empty = await runSearch({ question: "asthma readmission", query: "  " }, { client: c.client });
    expect(empty).toMatchObject({ status: "stopped", reason: "empty" });
    expect(c.calls.search).toHaveLength(0);
  });
});

describe("runSearch: results", () => {
  it("searches with the fixed queries and keeps PubMed's order with 1-based ranks", async () => {
    const { client, calls } = fakeClient();
    const out = await runSearch({ question: "asthma readmission" }, { client });
    expect(calls.search).toEqual([buildQueries("asthma readmission")]);
    expect(calls.fetch).toEqual([["30", "10", "20"]]);
    if (out.status !== "ok") throw new Error("expected ok");
    expect(out.articles.map((a) => [a.record.pmid, a.rank])).toEqual([
      ["30", 1],
      ["10", 2],
      ["20", 3],
    ]);
    expect(out.search.pmids).toEqual(["30", "10", "20"]);
  });

  it("fills sentences, top sentences, metrics and study type, and leaves citations null", async () => {
    const { client } = fakeClient();
    const out = await runSearch({ question: "asthma readmission" }, { client });
    if (out.status !== "ok") throw new Error("expected ok");
    const [first, second, third] = out.articles;
    expect(first.sentences.map((s) => s.id)).toEqual(["30:1", "30:2"]);
    expect(first.top.map((s) => s.id)).toEqual(["30:1"]);
    expect(first.metrics.some((m) => m.kind === "auc" && m.value === 0.71)).toBe(true);
    expect(first.studyType).toEqual({ label: "Not labelled", source: null });
    expect(second.studyType).toEqual({ label: "Randomized controlled trial", source: "article_type" });
    // No matching sentence: an empty top list, not an error.
    expect(second.top).toEqual([]);
    expect(second.metrics).toEqual([]);
    // No abstract at all still gives a view.
    expect(third.sentences).toEqual([]);
    expect(third.record.retracted).toBe(true);
    expect(out.articles.every((a) => a.citations === null)).toBe(true);
  });

  it("skips efetch and returns no articles when PubMed finds nothing", async () => {
    const { client, calls } = fakeClient({ pmids: [] });
    const out = await runSearch({ question: "asthma readmission" }, { client });
    expect(out).toMatchObject({ status: "ok", articles: [] });
    expect(calls.fetch).toHaveLength(0);
  });

  it("numbers rank by PubMed's list even when efetch leaves a PMID out", async () => {
    const { client } = fakeClient({ pmids: ["30", "99", "10"] });
    const out = await runSearch({ question: "asthma readmission" }, { client });
    if (out.status !== "ok") throw new Error("expected ok");
    expect(out.articles.map((a) => [a.record.pmid, a.rank])).toEqual([
      ["30", 1],
      ["10", 3],
    ]);
  });
});

describe("runSearch: failures", () => {
  it("reports pubmed_unavailable when the search fails", async () => {
    const { client } = fakeClient({ searchError: new PubmedUnavailableError("down") });
    expect(await runSearch({ question: "asthma readmission" }, { client })).toEqual({
      status: "error",
      code: "pubmed_unavailable",
      timings: expect.any(Array),
    });
  });

  it("reports pubmed_unavailable when the fetch fails", async () => {
    const { client } = fakeClient({ fetchError: new PubmedUnavailableError("down") });
    expect(await runSearch({ question: "asthma readmission" }, { client })).toEqual({
      status: "error",
      code: "pubmed_unavailable",
      timings: expect.any(Array),
    });
  });

  it("lets a cancel through as AbortError, not as an error outcome", async () => {
    const abort = new DOMException("cancelled", "AbortError");
    const { client } = fakeClient({ searchError: abort as unknown as Error });
    const ctl = new AbortController();
    ctl.abort();
    await expect(runSearch({ question: "asthma readmission" }, { client }, ctl.signal)).rejects.toMatchObject({
      name: "AbortError",
    });
  });

  it("does not turn an unexpected bug into a PubMed error", async () => {
    const { client } = fakeClient({ searchError: new TypeError("bug") });
    await expect(runSearch({ question: "asthma readmission" }, { client })).rejects.toThrow("bug");
  });
});

describe("runSearch: no tracing (SPEC-006 D3)", () => {
  const source = readFileSync(join(process.cwd(), "lib", "graph.ts"), "utf8");

  it("graph.ts holds no tracing code and reads no tracing setting", () => {
    expect(source).not.toMatch(/langsmith/i);
    expect(source).not.toMatch(/LANGCHAIN_/);
    expect(source).not.toMatch(/process\.env/);
    expect(source).not.toMatch(/callbacks|tracer|tracing/i);
    expect(source).not.toMatch(/from "@\/lib\/icite"/);
  });

  it("builds from the browser build of LangGraph", () => {
    expect(source).toMatch(/from "@langchain\/langgraph\/web"/);
  });

  it("running a search sets no LangSmith or LangChain setting", async () => {
    const before = Object.keys(process.env).filter((k) => /^(LANGSMITH|LANGCHAIN)_/.test(k));
    const { client } = fakeClient();
    await runSearch({ question: "asthma readmission" }, { client });
    const after = Object.keys(process.env).filter((k) => /^(LANGSMITH|LANGCHAIN)_/.test(k));
    expect(after).toEqual(before);
  });
});

describe("runSearch: per-node timings (R22)", () => {
  const NAMES = ["input_guard", "build_query", "search", "fetch", "rank", "extract"];

  it("an ok run times exactly the six nodes, in order", async () => {
    const { client } = fakeClient();
    const out = await runSearch({ question: "asthma readmission" }, { client });
    expect(out.timings.map((t) => t.name)).toEqual(NAMES);
    for (const t of out.timings) expect(t.ms).toBeGreaterThanOrEqual(0);
  });

  it("uses the injected clock", async () => {
    const { client } = fakeClient();
    let tick = 0;
    const out = await runSearch({ question: "asthma readmission" }, { client, now: () => (tick += 5) });
    expect(out.timings.every((t) => t.ms === 5)).toBe(true);
  });

  it("a phi stop times only input_guard", async () => {
    const { client } = fakeClient();
    const out = await runSearch({ question: "patient SSN 123-45-6789 asthma" }, { client });
    expect(out).toMatchObject({ status: "stopped", reason: "phi" });
    expect(out.timings.map((t) => t.name)).toEqual(["input_guard"]);
  });

  it("a no_topic stop times input_guard and build_query", async () => {
    const { client } = fakeClient();
    const out = await runSearch({ question: "what is the best of the" }, { client });
    expect(out).toMatchObject({ status: "stopped", reason: "no_topic" });
    expect(out.timings.map((t) => t.name)).toEqual(["input_guard", "build_query"]);
  });

  it("a PubMed failure ends the timings at the node that failed", async () => {
    const { client } = fakeClient({ fetchError: new PubmedUnavailableError("down") });
    const out = await runSearch({ question: "asthma readmission" }, { client });
    expect(out.timings.map((t) => t.name)).toEqual(["input_guard", "build_query", "search", "fetch"]);
  });
});
