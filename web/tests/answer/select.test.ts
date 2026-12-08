import { describe, expect, it } from "vitest";

import { evidenceItem } from "../../lib/answer/prompt";
import { selectEvidence } from "../../lib/answer/select";
import { ANSWER_PAPERS, MAX_ANSWER_SENTENCES, MAX_ANSWER_TOKENS, SENTENCES_PER_PAPER } from "../../lib/config";
import type { EvidenceSentence } from "../../lib/evidence/sentences";
import type { ArticleView } from "../../lib/graph";

// Every PMID and sentence here is invented.
function sents(pmid: number, n: number, text = "A short invented finding."): EvidenceSentence[] {
  return Array.from({ length: n }, (_, i) => ({ id: `${pmid}:${i + 1}`, pmid: String(pmid), section: null, text }));
}
function article(rank: number, top: EvidenceSentence[], retracted = false): ArticleView {
  return { rank, top, record: { pmid: top[0]?.pmid ?? String(90000000 + rank), retracted } } as unknown as ArticleView;
}
const cost = (s: EvidenceSentence) => Math.ceil(JSON.stringify(evidenceItem(s)).length / 4);

describe("selectEvidence", () => {
  it("returns [] for no articles", () => {
    expect(selectEvidence([])).toEqual([]);
  });

  it("goes round-robin: each paper's first sentence, then each paper's second", () => {
    const out = selectEvidence([article(1, sents(90000001, 3)), article(2, sents(90000002, 3))]);
    expect(out.map((s) => s.id)).toEqual([
      "90000001:1", "90000002:1", "90000001:2", "90000002:2", "90000001:3", "90000002:3",
    ]);
  });

  it("skips a retracted paper and takes the next one instead", () => {
    const papers = [article(1, sents(90000001, 2), true), article(2, sents(90000002, 2))];
    expect(selectEvidence(papers).map((s) => s.id)).toEqual(["90000002:1", "90000002:2"]);
  });

  it("returns [] when every paper is retracted", () => {
    expect(selectEvidence([article(1, sents(90000001, 2), true), article(2, sents(90000002, 2), true)])).toEqual([]);
  });

  it("uses only the first ANSWER_PAPERS papers that are not retracted", () => {
    const papers = Array.from({ length: ANSWER_PAPERS + 3 }, (_, i) => article(i + 1, sents(90000100 + i, 1), i === 0));
    const ids = selectEvidence(papers).map((s) => s.pmid);
    expect(ids.length).toBeLessThanOrEqual(MAX_ANSWER_SENTENCES);
    expect(ids).not.toContain("90000100");
    expect(new Set(ids).size).toBe(Math.min(ANSWER_PAPERS, MAX_ANSWER_SENTENCES));
    expect(ids).not.toContain(String(90000100 + ANSWER_PAPERS + 1));
  });

  it("takes at most SENTENCES_PER_PAPER from one paper", () => {
    const out = selectEvidence([article(1, sents(90000001, 10))]);
    expect(out).toHaveLength(SENTENCES_PER_PAPER);
  });

  it("stops at MAX_ANSWER_SENTENCES", () => {
    const papers = Array.from({ length: 5 }, (_, i) => article(i + 1, sents(90000200 + i, 3)));
    expect(selectEvidence(papers)).toHaveLength(MAX_ANSWER_SENTENCES);
  });

  it("stops before a sentence that would pass MAX_ANSWER_TOKENS", () => {
    const big = "x".repeat(2000);
    const papers = [article(1, sents(90000001, 3, big)), article(2, sents(90000002, 3, big))];
    const out = selectEvidence(papers);
    const total = out.reduce((n, s) => n + cost(s), 0);
    expect(out.length).toBeGreaterThan(0);
    expect(total).toBeLessThanOrEqual(MAX_ANSWER_TOKENS);
    expect(total + cost(big1(papers, out.length))).toBeGreaterThan(MAX_ANSWER_TOKENS);
  });

  it("returns [] when even the first sentence is over the token cap", () => {
    expect(selectEvidence([article(1, sents(90000001, 1, "x".repeat(MAX_ANSWER_TOKENS * 4 + 10)))])).toEqual([]);
  });
});

// The sentence that would have come next in round-robin order.
function big1(papers: ArticleView[], taken: number): EvidenceSentence {
  const order: EvidenceSentence[] = [];
  for (let r = 0; r < SENTENCES_PER_PAPER; r++) for (const p of papers) if (p.top[r]) order.push(p.top[r]);
  return order[taken];
}
