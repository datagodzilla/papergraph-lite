import { describe, expect, it } from "vitest";

import { MAX_QUERY_TERMS, MAX_QUERY_TRIES } from "@/lib/config";
import { QUESTION_WORDS, STOP_WORDS, buildQueries } from "@/lib/pubmed/query";

// SPEC-001 R1 and AC3: fixed code rules, no model chooses the query.
describe("buildQueries: brief cases", () => {
  it("drops stop words and question words, and splits 30-day", () => {
    expect(
      buildQueries("Which papers used machine learning to predict 30-day readmission in heart failure patients?")[0],
    ).toBe("machine learning 30 day readmission heart"); // SPEC-007: first query capped at 6 terms
  });

  it("builds fallbacks that each drop one more term from the end", () => {
    expect(
      buildQueries("How well does the LACE index predict hospital readmission compared with machine learning models?"),
    ).toEqual([
      "lace index hospital readmission machine learning",
      "lace index hospital readmission machine",
      "lace index hospital readmission",
    ]);
  });

  it("keeps digits and drops 'in', 'with' and 'patients'", () => {
    expect(
      buildQueries("Do SGLT2 inhibitors reduce heart failure hospitalization in patients with type 2 diabetes?")[0],
    ).toBe("sglt2 inhibitors heart failure hospitalization type"); // SPEC-007: first query capped at 6 terms
  });

  it("returns no queries when nothing is left", () => {
    expect(buildQueries("What is the best?")).toEqual([]);
  });

  it("keeps accented letters", () => {
    expect(buildQueries("Sjögren syndrome")[0]).toBe("sjögren syndrome");
  });

  it("handles a single term", () => {
    expect(buildQueries("sepsis")).toEqual(["sepsis"]);
  });
});

describe("buildQueries: edge cases", () => {
  it("returns [] for an empty or punctuation-only question", () => {
    expect(buildQueries("")).toEqual([]);
    expect(buildQueries("?!  ...")).toEqual([]);
  });

  it("never exceeds MAX_QUERY_TRIES and never holds an empty or duplicate query", () => {
    const qs = buildQueries("alpha beta gamma delta epsilon zeta");
    expect(qs).toHaveLength(MAX_QUERY_TRIES);
    expect(qs).toEqual(["alpha beta gamma delta epsilon zeta", "alpha beta gamma delta epsilon", "alpha beta gamma delta"]);
    for (const q of qs) expect(q.length).toBeGreaterThan(0);
    expect(new Set(qs).size).toBe(qs.length);
  });

  it("stops early when terms run out", () => {
    expect(buildQueries("sepsis shock")).toEqual(["sepsis shock", "sepsis"]);
  });

  it("keeps duplicate words as written (no dedupe of terms)", () => {
    expect(buildQueries("heart heart failure")[0]).toBe("heart heart failure");
  });

  it("is case-insensitive and NFKC-normalised", () => {
    expect(buildQueries("SEPSIS")).toEqual(["sepsis"]);
    expect(buildQueries("ＳＥＰＳＩＳ")).toEqual(["sepsis"]);
  });

  it("exports the word lists", () => {
    expect(STOP_WORDS.has("papers")).toBe(true);
    expect(STOP_WORDS.has("use")).toBe(true);
    expect(QUESTION_WORDS.has("models")).toBe(true);
    expect(QUESTION_WORDS.has("reported")).toBe(true);
    expect(QUESTION_WORDS.has("report")).toBe(true);
  });
});

// SPEC-007: the first query holds at most MAX_QUERY_TERMS terms; fallbacks drop one from the end.
describe("buildQueries: SPEC-007 term cap", () => {
  it("caps a 19-term question at 6 terms, in question order, then 5, then 4", () => {
    const terms = Array.from({ length: 19 }, (_, i) => `term${i + 1}`);
    expect(MAX_QUERY_TERMS).toBe(6);
    expect(buildQueries(terms.join(" "))).toEqual([
      "term1 term2 term3 term4 term5 term6",
      "term1 term2 term3 term4 term5",
      "term1 term2 term3 term4",
    ]);
  });

  it("leaves a question of 6 terms or fewer unchanged", () => {
    expect(buildQueries("alpha beta gamma delta epsilon zeta")[0]).toBe("alpha beta gamma delta epsilon zeta");
    expect(buildQueries("alpha beta gamma")).toEqual(["alpha beta gamma", "alpha beta", "alpha"]);
  });

  it("counts terms after word removal, not raw words", () => {
    expect(buildQueries("What is the effect of alpha and beta on gamma delta epsilon zeta eta?")[0]).toBe(
      "alpha beta gamma delta epsilon zeta",
    );
  });

  it("keeps the LACE case unchanged", () => {
    expect(
      buildQueries("How well does the LACE index predict hospital readmission compared with machine learning models?")[0],
    ).toBe("lace index hospital readmission machine learning");
  });
});
