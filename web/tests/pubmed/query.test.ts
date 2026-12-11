import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

import { MAX_QUERY_TERMS, MAX_QUERY_TRIES } from "@/lib/config";
import { FRAMING_WORDS, QUESTION_WORDS, STOP_WORDS, buildQueries, queryPhrases } from "@/lib/pubmed/query";

const evalDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../eval");
const loadEval = (name: string): unknown => JSON.parse(readFileSync(path.join(evalDir, name), "utf8"));
/** Each topic word must be a whole word of the query. */
const missingWords = (query: string, words: string[]): string[] => {
  const have = new Set(query.split(" "));
  return words.filter((w) => !have.has(w));
};

// SPEC-001 R1 and AC3: fixed code rules, no model chooses the query.
describe("buildQueries: brief cases", () => {
  it("drops stop words and question words, and splits 30-day", () => {
    expect(
      buildQueries("Which papers used machine learning to predict 30-day readmission in heart failure patients?")[0],
    ).toBe("machine learning 30 day readmission heart failure"); // SPEC-024 changed SPEC-007's expected value
  });

  it("builds fallbacks that each drop one more term from the end", () => {
    expect(
      buildQueries("How well does the LACE index predict hospital readmission compared with machine learning models?"),
    ).toEqual([
      // SPEC-024 changed SPEC-007's expected value: fallbacks drop whole phrases
      "lace index hospital readmission machine learning",
      "lace index hospital readmission",
      "lace index",
    ]);
  });

  it("keeps digits and drops 'in', 'with' and 'patients'", () => {
    expect(
      buildQueries("Do SGLT2 inhibitors reduce heart failure hospitalization in patients with type 2 diabetes?")[0],
    ).toBe("sglt2 inhibitors heart failure hospitalization type 2 diabetes"); // SPEC-024 changed SPEC-007's expected value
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

  it("counts phrases after word removal, not raw words", () => {
    // SPEC-024 changed SPEC-007's expected value: 3 phrases (alpha | beta | gamma … eta), all kept
    expect(buildQueries("What is the effect of alpha and beta on gamma delta epsilon zeta eta?")[0]).toBe(
      "alpha beta gamma delta epsilon zeta eta",
    );
  });

  it("keeps the LACE case unchanged", () => {
    expect(
      buildQueries("How well does the LACE index predict hospital readmission compared with machine learning models?")[0],
    ).toBe("lace index hospital readmission machine learning");
  });
});

// SPEC-024 D1 to D3 and ruling R1 (APPROVE-SPEC024-PLAN-20261210): the query is built from phrases, so the
// question's disease and drug phrases reach PubMed.
describe("buildQueries: SPEC-024 phrases", () => {
  it("AC1: stop, question and framing words and punctuation split phrases; a hyphen joins", () => {
    expect(
      queryPhrases("Which papers used machine learning to predict 30-day readmission in heart failure patients?"),
    ).toEqual([["machine", "learning"], ["30", "day", "readmission"], ["heart", "failure"]]);
    expect(queryPhrases("CHA2DS2-VASc, ATRIA or GARFIELD-AF")).toEqual([["cha2ds2", "vasc"], ["atria"], ["garfield", "af"]]);
  });

  it("AC1: leaves out parenthesised text and one-character phrases", () => {
    expect(buildQueries("What's the sensitivity of fecal immunochemical testing (FIT)?")[0]).toBe(
      "fecal immunochemical testing",
    );
    expect(queryPhrases("a, b and c d")).toEqual([["c", "d"]]);
  });

  it("AC2: keeps at most 6 phrases; fallbacks drop the last phrase", () => {
    expect(
      buildQueries("Do SGLT2 inhibitors reduce heart failure hospitalization in patients with type 2 diabetes?"),
    ).toEqual(["sglt2 inhibitors heart failure hospitalization type 2 diabetes", "sglt2 inhibitors heart failure hospitalization", "sglt2 inhibitors"]);
    expect(buildQueries("one, two, three, four, five, six, seven, eight")).toEqual([
      "one two three four five six",
      "one two three four five",
      "one two three four",
    ]);
  });

  it("R1: a phrase longer than 6 words is cut to 6; a lone phrase falls back word by word", () => {
    expect(buildQueries("machine learning mortality COPD exacerbation AUC")).toEqual([
      "machine learning mortality copd exacerbation auc",
      "machine learning mortality copd exacerbation",
      "machine learning mortality copd",
    ]);
    expect(queryPhrases("alpha beta gamma delta epsilon zeta eta theta")).toEqual([
      ["alpha", "beta", "gamma", "delta", "epsilon", "zeta"],
    ]);
  });

  it("Review Focus: unbalanced parentheses and edge hyphens never crash or join", () => {
    expect(buildQueries("sepsis (FIT")[0]).toBe("sepsis fit"); // an unclosed "(" drops nothing
    expect(buildQueries("sepsis () shock")[0]).toBe("sepsis shock");
    // Final review (Important 2): a removed (…) span splits like punctuation, so the words around it don't merge
    // into one phrase that the 6-word cut then trims.
    expect(queryPhrases("chronic obstructive pulmonary disease (COPD) exacerbation machine learning mortality")).toEqual([
      ["chronic", "obstructive", "pulmonary", "disease"],
      ["exacerbation", "machine", "learning", "mortality"],
    ]);
    // An edge hyphen splits like punctuation: "adults" never joins "based", nor "follow" "up". Only a space lies
    // between "based" and "follow", and a space doesn't split a phrase (D1; plan ruling, Task 1).
    expect(queryPhrases("sepsis - adults -based follow- up")).toEqual([["sepsis"], ["based", "follow"], ["up"]]);
  });

  it("AC3: each of Max's questions keeps its topic words in the first query", () => {
    // Max's accepted topic words (ACCEPT-SPEC-024-20261210, Questions for Max 1).
    const TOPIC: Record<string, string[]> = {
      Q01: ["chronic", "kidney", "disease", "type", "2", "diabetes"],
      Q02: ["cha2ds2", "vasc", "atria", "garfield", "af"],
      Q03: ["sepsis", "machine", "learning"],
      Q04: ["copd", "mortality"],
      Q05: ["diabetic", "retinopathy", "semaglutide"],
      Q06: ["bariatric", "surgery", "cancers"],
      Q07: ["apixaban", "rivaroxaban", "atrial", "fibrillation"],
      Q08: ["statin", "dementia"],
      Q09: ["fecal", "immunochemical", "colorectal", "cancer"],
      Q10: ["naion", "semaglutide"],
    };
    const questions = loadEval("questions.json") as { id: string; question: string }[];
    expect(questions.map((q) => q.id)).toEqual(Object.keys(TOPIC));
    for (const q of questions) {
      expect({ id: q.id, missing: missingWords(buildQueries(q.question)[0] ?? "", TOPIC[q.id]) }).toEqual({
        id: q.id,
        missing: [],
      });
    }
  });

  it("AC4: each fresh question keeps its topic words in the first query", () => {
    const fresh = loadEval("questions_query_check.json") as {
      questions: { id: string; question: string; topic: string[] }[];
    };
    expect(fresh.questions.map((q) => q.id)).toEqual(["F01", "F02", "F03", "F04", "F05", "F06"]);
    for (const q of fresh.questions) {
      expect({ id: q.id, missing: missingWords(buildQueries(q.question)[0] ?? "", q.topic) }).toEqual({
        id: q.id,
        missing: [],
      });
    }
  });

  it("AC5-side: FRAMING_WORDS is separate from QUESTION_WORDS", () => {
    for (const w of ["existing", "risk", "data", "did"]) expect(QUESTION_WORDS.has(w)).toBe(false);
    expect(FRAMING_WORDS.has("existing")).toBe(true);
  });
});
