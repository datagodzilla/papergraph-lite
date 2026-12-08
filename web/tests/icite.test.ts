import { describe, expect, it } from "vitest";

import { REQUEST_TIMEOUT_S } from "@/lib/config";
import { addCitations, citationCounts } from "@/lib/icite";
import type { ArticleView } from "@/lib/graph";
import type { PubmedRecord } from "@/lib/types";

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status });
}

function record(pmid: string): PubmedRecord {
  return {
    pmid,
    title: "Synthetic title",
    abstract: [],
    mesh: [],
    keywords: [],
    articleTypes: [],
    journal: "Synthetic Journal",
    year: 2024,
    retracted: false,
    titleSource: "article",
  };
}

function view(pmid: string, rank: number): ArticleView {
  return {
    record: record(pmid),
    rank,
    sentences: [],
    top: [],
    criteria: [],
    metrics: [],
    studyType: { label: "Not labelled", source: null },
    citations: null,
  };
}

/** A fake sleep the test fires by hand, so the time limit needs no real time. */
function fakeClock() {
  const sleeps: { ms: number; wake: () => void }[] = [];
  const sleep = (ms: number, signal?: AbortSignal) =>
    new Promise<void>((resolve, reject) => {
      sleeps.push({ ms, wake: resolve });
      signal?.addEventListener("abort", () => reject(new DOMException("cancelled", "AbortError")), { once: true });
    });
  return { sleep, sleeps };
}

describe("citationCounts", () => {
  it("asks iCite once for all PMIDs and maps each to its count, keeping 0", async () => {
    const urls: string[] = [];
    const { sleep } = fakeClock();
    const counts = await citationCounts(["11", "22", "33"], undefined, {
      fetch: async (url) => {
        urls.push(url);
        return json({ data: [{ pmid: 11, citation_count: 5 }, { pmid: 22, citation_count: 0 }] });
      },
      sleep,
    });
    expect(urls).toHaveLength(1);
    const u = new URL(urls[0]);
    expect(u.origin + u.pathname).toBe("https://icite.od.nih.gov/api/pubs");
    expect(u.searchParams.get("pmids")).toBe("11,22,33");
    expect(counts.get("11")).toBe(5);
    expect(counts.get("22")).toBe(0);
    expect(counts.has("33")).toBe(false);
  });

  it("makes no request for an empty list", async () => {
    let calls = 0;
    const { sleep } = fakeClock();
    const counts = await citationCounts([], undefined, {
      fetch: async () => {
        calls++;
        return json({ data: [] });
      },
      sleep,
    });
    expect(calls).toBe(0);
    expect(counts.size).toBe(0);
  });

  it("skips entries that are not a PMID with a whole-number count", async () => {
    const { sleep } = fakeClock();
    const counts = await citationCounts(["1", "2", "3"], undefined, {
      fetch: async () =>
        json({
          data: [
            { pmid: 1, citation_count: "7" },
            { pmid: 2, citation_count: -3 },
            { pmid: 3, citation_count: 4 },
            { citation_count: 9 },
            null,
          ],
        }),
      sleep,
    });
    expect([...counts.entries()]).toEqual([["3", 4]]);
  });

  it("returns an empty map on a bad status, a network error or an unreadable reply", async () => {
    const { sleep } = fakeClock();
    const bad: (() => Promise<Response>)[] = [
      async () => json({ data: [] }, 500),
      async () => json({ data: [] }, 429),
      async () => {
        throw new TypeError("network down");
      },
      async () => new Response("<html>not json</html>", { status: 200 }),
      async () => json({ unexpected: true }),
    ];
    for (const f of bad) {
      const counts = await citationCounts(["1"], undefined, { fetch: f, sleep });
      expect(counts.size).toBe(0);
    }
  });

  it("AC25: cancels the request after REQUEST_TIMEOUT_S and returns an empty map", async () => {
    const { sleep, sleeps } = fakeClock();
    let sawSignal: AbortSignal | undefined;
    const pending = citationCounts(["1"], undefined, {
      // Never answers; ends only when the request is cancelled.
      fetch: (_url, init) =>
        new Promise<Response>((_, reject) => {
          sawSignal = init?.signal ?? undefined;
          init?.signal?.addEventListener("abort", () => reject(new DOMException("cancelled", "AbortError")));
        }),
      sleep,
    });
    await new Promise((r) => setImmediate(r));
    const limit = sleeps.find((s) => s.ms === REQUEST_TIMEOUT_S * 1000);
    expect(limit, "a timer of REQUEST_TIMEOUT_S seconds was set").toBeDefined();
    expect(sawSignal?.aborted).toBe(false);
    limit!.wake();
    const counts = await pending;
    expect(counts.size).toBe(0);
    expect(sawSignal?.aborted).toBe(true);
  });

  it("also cuts off a reply body that never arrives", async () => {
    const { sleep, sleeps } = fakeClock();
    const pending = citationCounts(["1"], undefined, {
      fetch: async () => ({ ok: true, status: 200, json: () => new Promise(() => undefined) }) as unknown as Response,
      sleep,
    });
    await new Promise((r) => setImmediate(r));
    sleeps.find((s) => s.ms === REQUEST_TIMEOUT_S * 1000)!.wake();
    expect((await pending).size).toBe(0);
  });

  it("returns an empty map when the caller cancels", async () => {
    const { sleep } = fakeClock();
    const ctl = new AbortController();
    const pending = citationCounts(["1"], ctl.signal, {
      fetch: (_url, init) =>
        new Promise<Response>((_, reject) => {
          init?.signal?.addEventListener("abort", () => reject(new DOMException("cancelled", "AbortError")));
        }),
      sleep,
    });
    await new Promise((r) => setImmediate(r));
    ctl.abort();
    expect((await pending).size).toBe(0);
  });
});

describe("addCitations", () => {
  it("keeps every article with citations null when the map is empty", () => {
    const out = addCitations([view("1", 1), view("2", 2)], new Map());
    expect(out.map((a) => a.record.pmid)).toEqual(["1", "2"]);
    expect(out.every((a) => a.citations === null)).toBe(true);
  });

  it("keeps a count of 0 as 0, and leaves a missing PMID null", () => {
    const out = addCitations([view("1", 1), view("2", 2), view("3", 3)], new Map([["1", 0], ["2", 12]]));
    expect(out.map((a) => a.citations)).toEqual([0, 12, null]);
  });

  it("keeps PubMed's order and rank, and does not change its input", () => {
    const input = [view("9", 1), view("3", 2)];
    const out = addCitations(input, new Map([["3", 4]]));
    expect(out.map((a) => [a.record.pmid, a.rank])).toEqual([["9", 1], ["3", 2]]);
    expect(input.every((a) => a.citations === null)).toBe(true);
  });
});
