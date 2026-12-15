// SPEC-011 AC2: with the switch off, `extract` never calls extractMetrics and every article carries metrics: [].
// Synthetic records and a fake client only. The existing graph tests run with the switch on (vitest.config.mts).
import { describe, expect, it, vi } from "vitest";

import { runSearch } from "@/lib/graph";
import type { SearchResult } from "@/lib/pubmed/client";
import type { PubmedRecord } from "@/lib/types";

const spy = vi.hoisted(() => ({ calls: 0 }));
vi.mock("@/lib/evidence/metrics", async (importOriginal) => {
  const real = await importOriginal<typeof import("@/lib/evidence/metrics")>();
  return {
    ...real,
    extractMetrics: (...a: Parameters<typeof real.extractMetrics>) => {
      spy.calls++;
      return real.extractMetrics(...a);
    },
  };
});

const RECORDS: PubmedRecord[] = [
  {
    pmid: "30",
    title: "Synthetic title 30",
    abstract: [{ label: null, text: "Asthma readmission was studied in 1200 patients. AUC was 0.71 (95% CI 0.69-0.73)." }],
    mesh: [],
    keywords: [],
    articleTypes: [],
    journal: "Synthetic Journal",
    year: 2024,
    retracted: false,
    titleSource: "article",
  },
];

const client = {
  async search(queries: string[]): Promise<SearchResult> {
    return { query: queries[0] ?? "", translation: "", count: 1, pmids: ["30"], tried: [{ query: queries[0] ?? "", count: 1 }] };
  },
  async fetchRecords(ids: string[]): Promise<PubmedRecord[]> {
    return RECORDS.filter((r) => ids.includes(r.pmid));
  },
};

describe("runSearch with the metrics switch", () => {
  it("off: never calls extractMetrics and gives metrics: [] for every article", async () => {
    spy.calls = 0;
    const out = await runSearch({ question: "asthma readmission" }, { client, showMetrics: false });
    if (out.status !== "ok") throw new Error("expected ok");
    expect(out.articles).toHaveLength(1);
    expect(out.articles.every((a) => a.metrics.length === 0)).toBe(true);
    expect(spy.calls).toBe(0);
    // Everything else the extract node fills is still there.
    expect(out.articles[0].sentences.length).toBeGreaterThan(0);
    expect(out.articles[0].top.length).toBeGreaterThan(0);
  });

  // SPEC-031 D4: replaces "on: extracts metrics as before"; with the switch on, `extract` still reads no metrics.
  it("on: extract leaves metrics empty and never calls extractMetrics (SPEC-031 D4)", async () => {
    spy.calls = 0;
    const out = await runSearch({ question: "asthma readmission" }, { client, showMetrics: true });
    if (out.status !== "ok") throw new Error("expected ok");
    expect(out.articles[0].metrics).toEqual([]);
    expect(spy.calls).toBe(0);
  });
});
