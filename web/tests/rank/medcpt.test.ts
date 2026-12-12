// SPEC-001 AC15 (R10, R20), SPEC-025 D4 D5: reranking is repeatable, and when MedCPT fails, times out or returns bad
// scores, PubMed's order comes back. Every scorer here is a fake; nothing downloads a model.
import { afterEach, describe, expect, it, vi } from "vitest";

import type { ArticleView } from "@/lib/graph";
import { MISSING_TITLE } from "@/lib/pubmed/parse";
import { pairText, rerankTop, type PairScorer } from "@/lib/rank/medcpt";
import type { PubmedRecord } from "@/lib/types";

function rec(pmid: string, over: Partial<PubmedRecord> = {}): PubmedRecord {
  return {
    pmid,
    title: `Synthetic title ${pmid}`,
    titleSource: "article",
    abstract: [{ label: null, text: `Synthetic abstract ${pmid}.` }],
    mesh: [],
    keywords: [],
    articleTypes: [],
    journal: "Invented Journal",
    year: 2024,
    retracted: false,
    ...over,
  };
}

/** Papers in PubMed's order: rank 1 first. */
function papers(n: number): ArticleView[] {
  return Array.from({ length: n }, (_, i) => ({
    record: rec(String(1000 + i)),
    rank: i + 1,
    sentences: [],
    top: [],
    criteria: [],
    metrics: [],
    studyType: { label: "Unclassified", source: null },
    citations: null,
  })) as unknown as ArticleView[];
}

const pmids = (a: ArticleView[]) => a.map((x) => x.record.pmid);

/** Scores each text by a fixed table keyed on the PMID inside it; unknown PMIDs score 0. */
function tableScorer(scores: Record<string, number>): PairScorer {
  return async (_q, texts) => texts.map((t) => scores[/\d{4}/.exec(t)?.[0] ?? ""] ?? 0);
}

describe("rerankTop: order (AC15)", () => {
  it("puts higher scores first and says the order is MedCPT's", async () => {
    const r = await rerankTop("q", papers(3), tableScorer({ "1000": 0.1, "1001": 0.9, "1002": 0.5 }));
    expect(pmids(r.articles)).toEqual(["1001", "1002", "1000"]);
    expect(r.order).toBe("medcpt");
  });

  it("is repeatable: the same input twice gives the same order", async () => {
    const s = tableScorer({ "1000": 0.3, "1001": 0.3, "1002": 0.7, "1003": 0.1 });
    const a = await rerankTop("q", papers(4), s);
    const b = await rerankTop("q", papers(4), s);
    expect(pmids(a.articles)).toEqual(pmids(b.articles));
  });

  it("keeps PubMed's order between equal scores", async () => {
    const r = await rerankTop("q", papers(3), tableScorer({ "1000": 0.5, "1001": 0.5, "1002": 0.5 }));
    expect(pmids(r.articles)).toEqual(["1000", "1001", "1002"]);
  });

  it("treats scores that differ only after the 4th decimal as a tie (SPEC-025 D5)", async () => {
    const r = await rerankTop("q", papers(2), tableScorer({ "1000": 0.50001, "1001": 0.50004 }));
    expect(pmids(r.articles)).toEqual(["1000", "1001"]);
  });

  it("reranks only the first `top` papers; the rest keep PubMed's order below them", async () => {
    const seen: number[] = [];
    const scorer: PairScorer = async (q, texts) => {
      seen.push(texts.length);
      return tableScorer({ "1000": 0.1, "1001": 0.9, "1002": 0.99, "1003": 0.98 })(q, texts);
    };
    const r = await rerankTop("q", papers(4), scorer, { top: 2 });
    expect(seen).toEqual([2]);
    expect(pmids(r.articles)).toEqual(["1001", "1000", "1002", "1003"]);
  });

  it("works with fewer papers than `top`, and returns an empty list as PubMed's order without scoring", async () => {
    const r = await rerankTop("q", papers(2), tableScorer({ "1001": 1 }), { top: 50 });
    expect(pmids(r.articles)).toEqual(["1001", "1000"]);
    let called = false;
    const empty = await rerankTop("q", [], async () => ((called = true), []));
    expect(empty).toEqual({ articles: [], order: "pubmed" });
    expect(called).toBe(false);
  });

  it("sends the question and each paper's text to the scorer, in PubMed's order", async () => {
    const calls: { q: string; texts: string[] }[] = [];
    await rerankTop("asthma readmission", papers(2), async (q, texts) => (calls.push({ q, texts }), [0, 0]));
    expect(calls).toEqual([{ q: "asthma readmission", texts: [pairText(rec("1000")), pairText(rec("1001"))] }]);
  });
});

describe("rerankTop: failures give PubMed's order back (AC15, R20)", () => {
  const fallback = async (scorer: PairScorer, opts?: { timeoutMs?: number }) => {
    const r = await rerankTop("q", papers(3), scorer, opts);
    expect(pmids(r.articles)).toEqual(["1000", "1001", "1002"]);
    expect(r.order).toBe("pubmed-fallback");
  };

  it("when the scorer throws", () => fallback(async () => Promise.reject(new Error("model failed"))));

  // A slow scorer only; a model download that never finishes is SPEC-025 known limit K1.
  it("when the scorer is slower than the timeout", () =>
    fallback(() => new Promise((resolve) => setTimeout(() => resolve([3, 2, 1]), 200)), { timeoutMs: 20 }));

  describe("with no timeoutMs, the budget comes from rankTimeoutS() (SPEC-025 A3)", () => {
    afterEach(() => {
      vi.useRealTimers();
      vi.unstubAllEnvs();
    });
    // Scores arrive after 90 s: past the site's 60 s budget, inside the eval build's 180 s.
    const at90s = async () => {
      vi.useFakeTimers();
      const slow: PairScorer = () => new Promise((resolve) => setTimeout(() => resolve([1, 3, 2]), 90_000));
      const pending = rerankTop("q", papers(3), slow);
      await vi.advanceTimersByTimeAsync(90_000);
      return pending;
    };

    it("the site's 60 s budget gives PubMed's order", async () => {
      vi.stubEnv("NEXT_PUBLIC_TEST_MEDCPT", "");
      const r = await at90s();
      expect(r.order).toBe("pubmed-fallback");
      expect(pmids(r.articles)).toEqual(["1000", "1001", "1002"]);
    });

    it("the eval build's 180 s budget gives MedCPT's order", async () => {
      vi.stubEnv("NEXT_PUBLIC_TEST_MEDCPT", "1");
      const r = await at90s();
      expect(r.order).toBe("medcpt");
      expect(pmids(r.articles)).toEqual(["1001", "1002", "1000"]);
    });
  });

  it("when the scorer returns the wrong number of scores (Review Focus 4)", () => fallback(async () => [0.9, 0.1]));

  it("when a score is not a finite number (Review Focus 4)", () => fallback(async () => [0.9, Number.NaN, 0.1]));

  // SPEC-027 Review Focus 5: a fp16 model can emit NaN or Infinity. Pin test: rerankTop already rejects them.
  it("a non-finite score gives PubMed's order with the fallback label (Review Focus 5)", async () => {
    await fallback(async () => [0.9, Number.POSITIVE_INFINITY, 0.1]);
    await fallback(async () => [Number.NEGATIVE_INFINITY, 0.5, 0.1]);
    await fallback(async () => [0.9, Number.NaN, 0.1]);
  });

  it("a cancelled request rejects with AbortError, so the page can drop it", async () => {
    const ctl = new AbortController();
    ctl.abort();
    await expect(rerankTop("q", papers(2), async () => [1, 0], { signal: ctl.signal })).rejects.toMatchObject({
      name: "AbortError",
    });
  });
});

describe("rerankTop: a paper with nothing to score (M12)", () => {
  it("a paper with no title and no abstract is still ranked, with an empty text", async () => {
    const list = papers(3);
    list[1] = { ...list[1], record: rec("1001", { title: MISSING_TITLE, titleSource: "missing", abstract: [] }) } as ArticleView;
    const seen: string[][] = [];
    const r = await rerankTop("q", list, async (_q, texts) => (seen.push(texts), texts.map((t, i) => (t === "" ? 5 : i))));
    expect(seen[0]).toHaveLength(3);
    expect(seen[0][1]).toBe("");
    expect(r.order).toBe("medcpt");
    expect(pmids(r.articles)).toEqual(["1001", "1002", "1000"]);
  });
});

describe("pairText (SPEC-025 D5, Review Focus 3)", () => {
  it("is the title, a space, then the abstract parts joined by spaces, without labels", () => {
    const r = rec("1", {
      title: "A title",
      abstract: [
        { label: "Methods", text: "We did this." },
        { label: "Results", text: "It worked." },
      ],
    });
    expect(pairText(r)).toBe("A title We did this. It worked.");
  });

  it("is the title alone when the record has no abstract", () => {
    expect(pairText(rec("1", { title: "Only a title", abstract: [] }))).toBe("Only a title");
  });

  it("leaves out the missing-title message", () => {
    const r = rec("1", { title: MISSING_TITLE, titleSource: "missing", abstract: [{ label: null, text: "Text." }] });
    expect(pairText(r)).toBe("Text.");
    expect(pairText(r)).not.toContain(MISSING_TITLE);
  });
});
