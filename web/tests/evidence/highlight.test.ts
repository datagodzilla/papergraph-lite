import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { HighlightedText } from "@/components/results/highlighted-text";
import { criteriaSentences } from "@/lib/evidence/criteria";
import { findSpans, highlightTerms, topSentences } from "@/lib/evidence/highlight";
import { splitSentences, type EvidenceSentence } from "@/lib/evidence/sentences";
import type { PubmedRecord } from "@/lib/types";

function rec(parts: { label: string | null; text: string }[], pmid = "111"): PubmedRecord {
  return {
    pmid,
    title: "Synthetic title",
    abstract: parts,
    mesh: [],
    keywords: [],
    articleTypes: [],
    journal: "Synthetic Journal",
    year: 2024,
    retracted: false,
    titleSource: "article",
  };
}

function sents(texts: string[]): EvidenceSentence[] {
  return texts.map((text, i) => ({ id: `9:${i + 1}`, pmid: "9", section: null, text }));
}

describe("splitSentences", () => {
  it("splits at a full stop, keeping the decimal and the CI together", () => {
    const out = splitSentences(rec([{ label: null, text: "AUC was 0.71 (95% CI 0.69-0.73). Next." }]));
    expect(out.map((s) => s.text)).toEqual(["AUC was 0.71 (95% CI 0.69-0.73).", "Next."]);
  });

  it("does not end a sentence at vs., e.g. or et al.", () => {
    const text = "Model A vs. model B differed. Smith et al. reported gains, e.g. in older adults. Done.";
    const out = splitSentences(rec([{ label: null, text }]));
    expect(out.map((s) => s.text)).toEqual([
      "Model A vs. model B differed.",
      "Smith et al. reported gains, e.g. in older adults.",
      "Done.",
    ]);
  });

  it("numbers IDs from 1 across parts and keeps the section label", () => {
    const out = splitSentences(
      rec(
        [
          { label: "BACKGROUND", text: "One. Two." },
          { label: null, text: "Three." },
        ],
        "42",
      ),
    );
    expect(out.map((s) => [s.id, s.pmid, s.section])).toEqual([
      ["42:1", "42", "BACKGROUND"],
      ["42:2", "42", "BACKGROUND"],
      ["42:3", "42", null],
    ]);
  });

  it("returns sentence text that appears exactly in its record", () => {
    const r = rec([
      { label: "METHODS", text: "We enrolled 1.5 million  adults. Follow-up was 2 years!  Was it enough? Yes." },
      { label: "RESULTS", text: "Risk fell (p<0.01). Done" },
    ]);
    for (const s of splitSentences(r)) {
      expect(r.abstract.some((p) => p.text.includes(s.text))).toBe(true);
    }
  });

  it("returns [] for an empty abstract", () => {
    expect(splitSentences(rec([]))).toEqual([]);
  });

  // Regression: ISSUE-021. An abstract with reference numbers after the stop ("nerve.1 It is") came back as one
  // four-sentence "sentence", so one quote showed four claims (M2 review, Q10 quote 3).
  it("ends a sentence at a reference number after the stop, keeping the number with its sentence", () => {
    const text =
      "The condition is rare.1 It is more common in older adults.2,3 " +
      "A cohort study suggested a link.4-6 This review sums up the evidence.";
    const out = splitSentences(rec([{ label: null, text }]));
    expect(out.map((s) => s.text)).toEqual([
      "The condition is rare.1",
      "It is more common in older adults.2,3",
      "A cohort study suggested a link.4-6",
      "This review sums up the evidence.",
    ]);
  });

  it("does not treat a decimal, a lower-case follow-on or Fig. as a reference-number boundary", () => {
    const text = "The score was 3.2 Points higher in group A. It was seen before.1 and again here. See Fig.2 Panels differ.";
    const out = splitSentences(rec([{ label: null, text }]));
    expect(out.map((s) => s.text)).toEqual([
      "The score was 3.2 Points higher in group A.",
      "It was seen before.1 and again here.",
      "See Fig.2 Panels differ.",
    ]);
  });
});

describe("findSpans", () => {
  it("ignores case and matches whole words only", () => {
    expect(findSpans("Heart failures and FAILURE.", ["failure"])).toEqual([{ start: 19, end: 26 }]);
  });

  it("matches a multi-word term as a phrase with flexible whitespace", () => {
    expect(findSpans("In heart  failure, heart rate.", ["heart failure"])).toEqual([{ start: 3, end: 17 }]);
  });

  it("treats c++ as plain text", () => {
    expect(findSpans("Written in C++ and c.", ["c++"])).toEqual([{ start: 11, end: 14 }]);
  });

  it("merges overlapping and touching matches into one span, sorted", () => {
    expect(findSpans("heart failure", ["heart failure", "failure", "heart"])).toEqual([{ start: 0, end: 13 }]);
    expect(findSpans("ab cd", ["cd", "ab"])).toEqual([
      { start: 0, end: 2 },
      { start: 3, end: 5 },
    ]);
  });

  it("returns [] for no terms, blank terms or no match", () => {
    expect(findSpans("text", [])).toEqual([]);
    expect(findSpans("text", ["  ", ""])).toEqual([]);
    expect(findSpans("text", ["zzz"])).toEqual([]);
  });

  it("uses Unicode word boundaries", () => {
    expect(findSpans("naïve", ["na"])).toEqual([]);
    expect(findSpans("(β-blocker)", ["β"])).toEqual([{ start: 1, end: 2 }]);
  });
});

describe("highlightTerms", () => {
  it("keeps quoted phrases from the translation without field tags", () => {
    expect(highlightTerms("", '"heart failure"[MeSH Terms] OR "readmission"[All Fields]')).toEqual([
      "heart failure",
      "readmission",
    ]);
  });

  it("adds the key terms of the question and removes duplicates ignoring case", () => {
    const terms = highlightTerms(
      "Which papers used machine learning to predict readmission?",
      '"Readmission"[All Fields] AND "patient readmission"[MeSH Terms]',
    );
    expect(terms).toEqual(["machine", "learning", "readmission", "patient readmission"]);
  });

  it("works with an empty translation", () => {
    expect(highlightTerms("sglt2 inhibitors", "")).toEqual(["sglt2", "inhibitors"]);
  });
});

describe("topSentences", () => {
  const s = sents(["alpha only.", "alpha beta.", "nothing here.", "alpha beta gamma.", "beta alone."]);

  it("orders by number of different terms matched, then by position, and drops non-matches", () => {
    expect(topSentences(s, ["alpha", "beta", "gamma"], 10).map((x) => x.id)).toEqual(["9:4", "9:2", "9:1", "9:5"]);
  });

  it("counts a repeated term once and limits to n", () => {
    const rep = sents(["alpha alpha alpha.", "alpha beta."]);
    expect(topSentences(rep, ["alpha", "beta"], 1).map((x) => x.id)).toEqual(["9:2"]);
  });
});

describe("criteriaSentences", () => {
  it("keeps inclusion and exclusion sentences that name a group", () => {
    const out = criteriaSentences(
      sents([
        "Patients aged 65 or older were included.",
        "We excluded patients with dialysis.",
        "These factors were included in the model.",
        "Eligible participants had diabetes.",
        "Inclusion criteria: adults with asthma.",
        "Patients did well.",
      ]),
    );
    expect(out.map((x) => x.text)).toEqual([
      "Patients aged 65 or older were included.",
      "We excluded patients with dialysis.",
      "Eligible participants had diabetes.",
      "Inclusion criteria: adults with asthma.",
    ]);
  });
});

describe("HighlightedText", () => {
  it("shows markup in article text as text, never as elements", () => {
    const html = renderToStaticMarkup(
      createElement(HighlightedText, { text: "<img src=x onerror=alert(1)> failure", terms: ["failure"] }),
    );
    expect(html).not.toContain("<img");
    expect(html).toContain("&lt;img src=x onerror=alert(1)&gt;");
  });

  it("wraps each match in a mark element", () => {
    const html = renderToStaticMarkup(
      createElement(HighlightedText, { text: "Heart failure rose.", terms: ["heart failure"] }),
    );
    expect(html).toContain("<mark");
    expect(html).toMatch(/<mark[^>]*>Heart failure<\/mark> rose\./);
  });

  it("renders plain text when there are no terms", () => {
    const html = renderToStaticMarkup(createElement(HighlightedText, { text: "Plain.", terms: [] }));
    expect(html).not.toContain("<mark");
    expect(html).toContain("Plain.");
  });
});
