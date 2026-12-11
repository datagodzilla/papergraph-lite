import { describe, expect, it } from "vitest";

import { evidenceItem } from "../../lib/answer/prompt";
import { isBackground, selectEvidence } from "../../lib/answer/select";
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

// SPEC-018 (ISSUE-019): evidence covers the question's content words, from every result, within the same limits.
describe("selectEvidence with the question (SPEC-018)", () => {
  /** A paper whose sentences are the given texts; its `top` is its first sentence, as highlight ranking might give. */
  function paper(rank: number, texts: string[], retracted = false): ArticleView {
    const pmid = String(90001000 + rank);
    const sentences = texts.map((text, i) => ({ id: `${pmid}:${i + 1}`, pmid, section: null, text }));
    return { rank, top: sentences.slice(0, 1), sentences, record: { pmid, retracted } } as unknown as ArticleView;
  }
  const filler = (from: number, to: number) =>
    Array.from({ length: to - from + 1 }, (_, i) => paper(from + i, ["A short invented finding.", "Another invented line."]));

  it("AC1: a topic word found only in the 20th paper reaches the evidence, first", () => {
    const papers = [...filler(1, 19), paper(20, ["Background text.", "Readmission fell in children with asthma."]), ...filler(21, 25)];
    const out = selectEvidence(papers, "Does asthma readmission fall in children?");
    expect(out[0].id).toBe("90001020:2");
    expect(out.length).toBeLessThanOrEqual(MAX_ANSWER_SENTENCES);
  });

  it("AC1: covers several content words across papers, then fills with today's picks", () => {
    const papers = [...filler(1, 9), paper(10, ["Sepsis onset was predicted."]), paper(30, ["External validation lowered performance."])];
    const out = selectEvidence(papers, "How well do models predict sepsis onset, and does performance drop on external validation?");
    // Most uncovered stems first: external, validation, performance (3) before sepsis, onset (2; "predict" frames).
    expect(out.slice(0, 2).map((x) => x.id)).toEqual(["90001030:1", "90001010:1"]);
    expect(out.slice(2).map((x) => x.id)).toEqual(selectEvidence([...filler(1, 9)]).slice(0, out.length - 2).map((x) => x.id));
  });

  it("AC2: never more than 8 sentences, 3 per paper, or the token cap; never a retracted paper", () => {
    const rich = "Asthma readmission in children fell after discharge education.";
    const papers = [paper(1, [rich, rich, rich, rich, rich]), paper(2, [rich, rich, rich, rich]), paper(3, [rich, rich, rich, rich]), paper(4, ["Asthma readmission rose."], true)];
    const out = selectEvidence(papers, "asthma readmission children discharge education");
    expect(out.length).toBeLessThanOrEqual(MAX_ANSWER_SENTENCES);
    const per = new Map<string, number>();
    for (const x of out) per.set(x.pmid, (per.get(x.pmid) ?? 0) + 1);
    expect(Math.max(...per.values())).toBeLessThanOrEqual(SENTENCES_PER_PAPER);
    expect(out.some((x) => x.pmid === "90001004")).toBe(false);
    const long = "Readmission " + "word ".repeat(1200);
    const heavy = [paper(1, [long]), paper(2, [long]), paper(3, ["Readmission was rare."])];
    const capped = selectEvidence(heavy, "readmission");
    expect(capped.reduce((n, x) => n + cost(x), 0)).toBeLessThanOrEqual(MAX_ANSWER_TOKENS);
  });

  it("AC2: the cover pass itself stops at 3 per paper and 8 in all", () => {
    const words = ["ozone", "pollen", "smoking", "obesity", "insulin", "metformin", "statin", "warfarin", "heparin", "aspirin"];
    const papers = [
      paper(1, ["Asthma.", "Readmission.", "Children.", "Discharge.", "Education."]),
      ...words.map((w, i) => paper(i + 2, [`${w[0].toUpperCase()}${w.slice(1)}.`])),
    ];
    const out = selectEvidence(papers, `asthma readmission children discharge education ${words.join(" ")}`);
    expect(out.map((x) => x.id)).toEqual([
      "90001001:1", "90001001:2", "90001001:3",
      "90001002:1", "90001003:1", "90001004:1", "90001005:1", "90001006:1",
    ]);
  });

  it("AC3: with no content word in any result, the evidence is today's round-robin selection", () => {
    const papers = filler(1, 12);
    expect(selectEvidence(papers, "What about tirzepatide and NAION?").map((x) => x.id)).toEqual(
      Array.from({ length: 8 }, (_, i) => `${90001001 + i}:1`),
    );
    expect(selectEvidence(papers, "What about tirzepatide and NAION?")).toEqual(selectEvidence(papers));
    expect(selectEvidence(papers, "")).toEqual(selectEvidence(papers));
  });

  it("AC4: framing words, the ignored function words and one-character tokens never drive a cover pick", () => {
    const papers = [
      ...filler(1, 8),
      paper(15, ["There have been many studies compared between them."]),
      paper(16, ["s s s s."]),
      paper(17, ["Readmission rose."]),
    ];
    const out = selectEvidence(papers, "What's there? Have studies been compared between groups on readmission?");
    const ids = out.map((x) => x.id);
    expect(ids[0]).toBe("90001017:1");
    expect(ids).not.toContain("90001015:1");
    expect(ids).not.toContain("90001016:1");
  });

  it("AC5: every sentence comes from the results it was given", () => {
    const papers = [...filler(1, 19), paper(20, ["Readmission fell in children with asthma."])];
    const given = new Set(papers.flatMap((p) => p.sentences.map((x) => x.id)));
    for (const x of selectEvidence(papers, "asthma readmission children")) expect(given.has(x.id)).toBe(true);
  });
});

// SPEC-024 D4 (ISSUE-019): background sentences stay out of the answer evidence. Every PMID and sentence is invented.
describe("selectEvidence: SPEC-024 background", () => {
  /** A paper whose sentences carry the given [section, text] pairs; `top` is its sentences in order, as given. */
  function labelled(rank: number, rows: [string | null, string][]): ArticleView {
    const pmid = String(90002000 + rank);
    const sentences = rows.map(([section, text], i) => ({ id: `${pmid}:${i + 1}`, pmid, section, text }));
    return { rank, top: sentences.slice(0, SENTENCES_PER_PAPER), sentences, record: { pmid, retracted: false } } as unknown as ArticleView;
  }
  const ids = (out: EvidenceSentence[]) => out.map((x) => x.id);

  it("isBackground reads the label's first word, in any case and with punctuation", () => {
    for (const l of ["Background", "BACKGROUND:", "Background and Aims", "Purpose", "Objectives", "Context", "Rationale"])
      expect(isBackground(l)).toBe(true);
    for (const l of [null, "Methods", "Results", "Topic", "Conclusions", "Unlabelled", "Methods and analysis"])
      expect(isBackground(l)).toBe(false);
  });

  it("AC6: the cover pass never returns a background sentence, even when it holds the most question words", () => {
    const papers = [
      labelled(1, [
        ["Background", "Sepsis mortality in adults with shock remains high."],
        ["Results", "Sepsis mortality fell."],
      ]),
    ];
    const out = selectEvidence(papers, "Does sepsis mortality fall in shock?");
    expect(ids(out)).not.toContain("90002001:1");
    expect(ids(out)[0]).toBe("90002001:2");
  });

  it("AC6: the fill pass skips a background sentence in a paper's top sentences", () => {
    const papers = [
      labelled(1, [
        ["Results", "An invented finding."],
        ["Introduction", "An invented framing line."],
        ["Conclusions", "An invented conclusion."],
      ]),
    ];
    expect(ids(selectEvidence(papers))).toEqual(["90002001:1", "90002001:3"]);
  });

  it("AC6: unlabelled sentences and other labels are unaffected", () => {
    const papers = [
      labelled(1, [
        [null, "An invented finding."],
        ["Methods", "An invented method."],
        ["Topic", "An invented topic line."],
      ]),
    ];
    expect(ids(selectEvidence(papers))).toEqual(["90002001:1", "90002001:2", "90002001:3"]);
  });

  it("Review Focus: a paper with only background sentences gives none, and later papers still fill the slots", () => {
    const papers = [
      labelled(1, [
        ["BACKGROUND:", "An invented framing line."],
        ["Aims", "An invented aim."],
        ["Objective", "An invented objective."],
      ]),
      labelled(2, [
        ["Results", "An invented finding."],
        ["Conclusions", "An invented conclusion."],
      ]),
    ];
    const out = selectEvidence(papers, "Does an invented framing aim hold?");
    expect(out.some((x) => x.pmid === "90002001")).toBe(false);
    expect(ids(out)).toEqual(["90002002:1", "90002002:2"]);
  });
});
