import { describe, expect, it } from "vitest";

import { askedWords, checkAnswer, checkCitations, checkGrounding, checkNumbers, checkPicks, groundingGaps, groundingRetryLine } from "../../lib/answer/checks";
import type { EvidenceSentence } from "../../lib/evidence/sentences";
import type { Claim, ClaimDraft, VerifiedClaim } from "../../lib/answer/types";

// Ported from PaperGraph tests/test_qa.py. Every sentence and ID here is invented.
function sentence(id: string, text: string): EvidenceSentence {
  return { id, pmid: id.split(":")[0], section: null, text };
}
const S1 = sentence("90000001:1", "Matched controls had a lower rate of death.");
const S2 = sentence("90000002:1", "A second cohort reported fewer admissions.");
const EVIDENCE = [S1, S2];

function verified(text: string, sentenceText: string, id = "90000001:1"): VerifiedClaim[] {
  return [{ text, citations: [sentence(id, sentenceText)] }];
}

describe("checkCitations", () => {
  it("passes a claim whose IDs are in the evidence and returns the full sentences", () => {
    const r = checkCitations([{ text: "Controls did better.", sentenceIds: ["90000001:1"] }], EVIDENCE);
    expect(r.problems).toEqual([]);
    expect(r.verified).toEqual([{ text: "Controls did better.", citations: [S1] }]);
  });

  it("rejects a claim with no IDs", () => {
    const r = checkCitations([{ text: "Controls did better.", sentenceIds: [] }], EVIDENCE);
    expect(r.problems).toEqual(["claim 1 cites no sentence"]);
    expect(r.verified).toEqual([]);
  });

  it("rejects an ID that is not in this search", () => {
    const r = checkCitations([{ text: "x", sentenceIds: ["90000001:1", "99999999:1"] }], EVIDENCE);
    expect(r.problems).toEqual(["claim 1 cites sentence(s) not found in this search: 99999999:1"]);
    expect(r.verified).toEqual([]);
  });

  it("rejects a PMID named in the claim but not cited", () => {
    const r = checkCitations([{ text: "As PMID 90000002 shows, controls did better.", sentenceIds: ["90000001:1"] }], EVIDENCE);
    expect(r.problems).toEqual(["claim 1 names PMID(s) it does not cite: 90000002"]);
  });

  it("accepts a named PMID that is cited", () => {
    const r = checkCitations([{ text: "PMID: 90000001 reports it.", sentenceIds: ["90000001:1"] }], EVIDENCE);
    expect(r.problems).toEqual([]);
  });

  it("cites a repeated ID once", () => {
    const r = checkCitations([{ text: "x", sentenceIds: ["90000001:1", "90000001:1"] }], EVIDENCE);
    expect(r.verified[0].citations).toEqual([S1]);
  });

  it("numbers claims from 1 and keeps the good ones", () => {
    const claims: Claim[] = [
      { text: "ok", sentenceIds: ["90000001:1"] },
      { text: "bad", sentenceIds: [] },
    ];
    const r = checkCitations(claims, EVIDENCE);
    expect(r.problems).toEqual(["claim 2 cites no sentence"]);
    expect(r.verified).toHaveLength(1);
  });
});

describe("checkGrounding", () => {
  it("passes a question word with the same stem (matching / matched)", () => {
    const claims = verified("Matching lowered death.", "Matched controls had a lower rate of death.");
    expect(checkGrounding("Does matching change death?", claims)).toEqual([]);
  });

  it("flags a question word the cited sentence lacks", () => {
    const claims = verified("Mortality was lower.", "Controls had a lower rate of events.");
    expect(checkGrounding("What is the mortality?", claims)).toEqual([
      "claim 1 says 'mortality' but its cited sentence does not",
    ]);
  });

  it("passes when the claim shares no word with the question", () => {
    expect(checkGrounding("What is the mortality?", verified("Rates were lower.", "Rates were lower."))).toEqual([]);
  });
});

describe("checkNumbers", () => {
  const msg = (n: string) => [`claim 1 has a number not in its cited sentences: ${n}`];

  it.each([
    ["The AUC was 0.71.", "The AUC was 0·71."],
    ["The change was −0.12.", "The change was -0.12."],
    ["The cohort had 1 472 819 people.", "The cohort had 1,472,819 people."],
    ["Use was 12.5%.", "Use was 12.5 %."],
    ["The hazard ratio was 1.10–1.52.", "The hazard ratio was 1.10–1.52."],
  ])("passes the same value: %s", (claim, sentenceText) => {
    expect(checkNumbers(verified(claim, sentenceText))).toEqual([]);
  });

  it("flags a changed digit", () => {
    expect(checkNumbers(verified("The AUC was 0.72.", "The AUC was 0.71."))).toEqual(msg("0.72"));
  });

  it("flags a flipped sign", () => {
    expect(checkNumbers(verified("The change was 0.12.", "The change was −0.12."))).toEqual(msg("0.12"));
  });

  it("reads a range as two positive numbers, never a negative", () => {
    const r = checkNumbers(verified("The ratio was 1.10–1.52.", "The ratio was 2.00."));
    expect(r).toEqual([...msg("1.10"), ...msg("1.52")]);
    expect(r.join(" ")).not.toContain("-1.52");
    expect(r.join(" ")).not.toContain("−1.52");
  });

  it("reads a minus after a bracket as a sign", () => {
    expect(checkNumbers(verified("Change (-0.12).", "Change (−0.12)."))).toEqual([]);
  });

  it("does not check the digits of a cited PMID in the claim", () => {
    expect(checkNumbers(verified("PMID 90000001 found 0.71.", "AUC 0.71."))).toEqual([]);
  });

  it("does not check a cited sentence ID in the claim", () => {
    expect(checkNumbers(verified("Found 0.71 [90000001:1].", "AUC 0.71."))).toEqual([]);
  });

  it("ignores digits inside a name such as HbA1c", () => {
    expect(checkNumbers(verified("HbA1c fell.", "HbA1c fell."))).toEqual([]);
  });

  it("accepts a number in any cited sentence", () => {
    const claims: VerifiedClaim[] = [
      { text: "AUC 0.71 and 0.80.", citations: [sentence("90000001:1", "AUC 0.71."), sentence("90000002:1", "AUC 0.80.")] },
    ];
    expect(checkNumbers(claims)).toEqual([]);
  });
});

describe("checkAnswer", () => {
  const good: ClaimDraft = { status: "answered", claims: [{ text: "Matched controls had fewer deaths.", sentenceIds: ["90000001:1"] }] };

  it("returns the verified claims when every check passes", () => {
    expect(checkAnswer("Does matching reduce death?", good, EVIDENCE)).toEqual({
      ok: true,
      claims: [{ text: "Matched controls had fewer deaths.", citations: [S1] }],
    });
  });

  it("treats not_enough_evidence as a citation failure with no claims", () => {
    expect(checkAnswer("q", { status: "not_enough_evidence", claims: [] }, EVIDENCE)).toEqual({
      ok: false,
      failed: "citation",
      problems: ["no claims"],
    });
  });

  it("fails an answered draft with no claims", () => {
    expect(checkAnswer("q", { status: "answered", claims: [] }, EVIDENCE)).toMatchObject({ ok: false, failed: "citation" });
  });

  it("fails on citation first", () => {
    const draft: ClaimDraft = { status: "answered", claims: [{ text: "Mortality was 0.99. You should act.", sentenceIds: [] }] };
    expect(checkAnswer("mortality?", draft, EVIDENCE)).toEqual({ ok: false, failed: "citation", problems: ["claim 1 cites no sentence"] });
  });

  it("fails on grounding before number", () => {
    const draft: ClaimDraft = { status: "answered", claims: [{ text: "Mortality was 0.99.", sentenceIds: ["90000001:1"] }] };
    expect(checkAnswer("What about mortality?", draft, EVIDENCE)).toMatchObject({ ok: false, failed: "grounding" });
  });

  it("fails on number before output", () => {
    const draft: ClaimDraft = { status: "answered", claims: [{ text: "Matched controls had 5 deaths. We recommend it.", sentenceIds: ["90000001:1"] }] };
    expect(checkAnswer("matched?", draft, EVIDENCE)).toMatchObject({ ok: false, failed: "number" });
  });

  it("fails on output last, with reason codes as problems", () => {
    const draft: ClaimDraft = { status: "answered", claims: [{ text: "Matched controls had fewer deaths; we recommend it.", sentenceIds: ["90000001:1"] }] };
    expect(checkAnswer("matched?", draft, EVIDENCE)).toEqual({ ok: false, failed: "output", problems: ["advice:recommend"] });
  });
});

describe("checkNumbers fix round 1", () => {
  const msg = (n: string) => `claim 1 has a number not in its cited sentences: ${n}`;
  const run = (claim: string, sentenceText: string) => checkNumbers(verified(claim, sentenceText));

  it("groups thin and narrow no-break spaces (F1)", () => {
    expect(run("The cohort had 1,472,819 people.", "The cohort had 1\u2009472\u2009819 people.")).toEqual([]);
    expect(run("The cohort had 1,472,819 people.", "The cohort had 1\u202f472\u202f819 people.")).toEqual([]);
    expect(run("The cohort had 1\u00a0472\u00a0819 people.", "The cohort had 1,472,819 people.")).toEqual([]);
  });

  it("reads leading-dot decimals (F2)", () => {
    expect(run("P = .03.", "P = .03.")).toEqual([]);
    expect(run("P = .04.", "P = .03.")).toEqual([msg("0.04")]);
    expect(run("P = ·04.", "P = ·03.")).toEqual([msg("0.04")]);
    expect(run("P = ·03.", "P = .03.")).toEqual([]);
  });

  it("reads a dash before a number as a minus unless a digit comes directly before it (F3)", () => {
    expect(run("r was 0.45.", "r=\u22120.45.")).toEqual([msg("0.45")]);
    expect(run("r was \u22120.12.", "r was 0.12.")).toEqual([msg("-0.12")]);
    expect(run("β=-0.12.", "β=-0.12.")).toEqual([]);
    expect(run("CI [\u22120.30; \u22120.10].", "CI 1.00.")).toEqual([msg("-0.30"), msg("-0.10")]);
    expect(run("CI \u22120.30\u2013\u22120.10.", "CI 1.00.")).toEqual([msg("-0.30"), msg("-0.10")]);
    expect(run("HR 1.10\u20131.52.", "HR 2.00.")).toEqual([msg("1.10"), msg("1.52")]);
  });

  it("ignores a bare or bracketed cited PMID but checks an uncited number (F4)", () => {
    expect(run("Study 90000001 found 0.71.", "AUC 0.71.")).toEqual([]);
    expect(run("Found 0.71 [90000001].", "AUC 0.71.")).toEqual([]);
    expect(run("Study 90000009 found 0.71.", "AUC 0.71.")).toEqual([msg("90000009")]);
  });

  it("removes cited IDs longest first", () => {
    const claims: VerifiedClaim[] = [
      { text: "Found 0.71 [90000001:12].", citations: [sentence("90000001:1", "AUC 0.71."), sentence("90000001:12", "AUC 0.71.")] },
    ];
    expect(checkNumbers(claims)).toEqual([]);
  });
});

describe("checkNumbers percent ranges", () => {
  const msg = (n: string) => `claim 1 has a number not in its cited sentences: ${n}`;
  const run = (claim: string, sentenceText: string) => checkNumbers(verified(claim, sentenceText));

  it("a percent range keeps both numbers positive (regression: 50%–60%)", () => {
    expect(run("Use was 50% and 60%.", "Use was 50%–60%.")).toEqual([]);
    expect(run("Use was 50% and 60%.", "Use was 50% – 60%.")).toEqual([]);
    expect(run("Use was 50 % and 60 %.", "Use was 50 %–60 %.")).toEqual([]);
    expect(run("between 50% and 60%", "Use was 50%–60%.")).toEqual([]);
    expect(run("Use was 50% and -60%.", "Use was 50%–60%.")).toEqual([msg("-60")]);
  });

  it("keeps the other sign rules", () => {
    expect(run("rose by 5% −0.3", "rose by 5% −0.3")).toEqual([]);
    expect(run("rose by 5% 0.3", "rose by 5% −0.3")).toEqual([msg("0.3")]);
    expect(run("r=0.45", "r=−0.45")).toEqual([msg("0.45")]);
    expect(run("HR 1.10 to 1.52", "HR 1.10–1.52")).toEqual([]);
    expect(run("COVID-19", "COVID-19")).toEqual([]);
    expect(run("COVID 19", "COVID-19")).toEqual([]);
  });
});

describe("checkNumbers glued minus after a percent", () => {
  const msg = (n: string) => `claim 1 has a number not in its cited sentences: ${n}`;
  const run = (claim: string, sentenceText: string) => checkNumbers(verified(claim, sentenceText));

  it("a minus glued to a percent stays a sign (regression: 5%−0.3)", () => {
    expect(run("rose 5% and -0.3", "rose 5%−0.3")).toEqual([]);
    expect(run("rose 5% and 0.3", "rose 5%−0.3")).toEqual([msg("0.3")]);
    expect(run("rose 5%", "rose 5%−0.3")).toEqual([]);
    expect(run("rose 5% and -0.3", "rose 5% and 0.3")).toEqual([msg("-0.3")]);
    expect(run("rose 5% and (−12%)", "rose 5% and (−12%)")).toEqual([]);
    expect(run("rose 5% and 12%", "rose 5% and (−12%)")).toEqual([msg("12")]);
  });

  it("a percent range still keeps both numbers positive", () => {
    for (const s of ["Use was 50%–60%.", "Use was 50% – 60%.", "Use was 50 %–60 %.", "Use was 50%–60 %."]) {
      expect(run("between 50% and 60%", s)).toEqual([]);
      expect(run("50% and -60%", s)).toEqual([msg("-60")]);
    }
  });

  it("documents the fail-safe: 50%–60 with no second % reads -60", () => {
    expect(run("between 50% and 60", "Use was 50%–60.")).toEqual([msg("60")]);
    expect(run("between 50% and -60", "Use was 50%–60.")).toEqual([]);
  });

  it("keeps the other sign rules", () => {
    expect(run("r=0.45", "r=−0.45")).toEqual([msg("0.45")]);
    expect(run("HR 1.10 to 1.52", "HR 1.10–1.52")).toEqual([]);
    expect(run("COVID 19", "COVID-19")).toEqual([]);
  });
});

// SPEC-017 D3 (ISSUE-019): the words grounding named, so the live eval can record them. Since D1 was released
// (RELEASE-SPEC-017-D1-20261210) framing and function words are no longer named, so this uses content words.
describe("groundingGaps", () => {
  it("lists, per failing claim, the question words its cited sentences lack, lower case as the problem lines give them", () => {
    const claims = [
      ...verified("Sepsis scores were validated in Dialysis.", "Two scores were validated."),
      ...verified("Validated scores exist.", "Two scores were validated.", "90000001:2"),
    ];
    expect(groundingGaps("Were Sepsis scores validated in Dialysis?", claims)).toEqual([
      { claim: 1, words: ["sepsis", "dialysis"] },
    ]);
  });

  it("checkGrounding gives the same problem lines as before, built from the gaps", () => {
    const claims = verified("Mortality was lower.", "Controls had a lower rate of events.");
    expect(groundingGaps("What is the mortality?", claims)).toEqual([{ claim: 1, words: ["mortality"] }]);
    expect(checkGrounding("What is the mortality?", claims)).toEqual(["claim 1 says 'mortality' but its cited sentence does not"]);
  });
});

// SPEC-020 (ISSUE-019 row 19): the grounding retry names, per missing word, the evidence sentences that hold it.
describe("groundingRetryLine (SPEC-020)", () => {
  const E = [
    sentence("90000011:1", "Deaths fell in matched controls."),
    sentence("90000012:2", "Asthma admissions were rare."),
    sentence("90000013:1", "Death and asthma were both recorded."),
    sentence("90000014:3", "Asthma cohorts were small."),
    sentence("90000015:1", "Asthma was common."),
  ];

  it("AC1: names each missing word's sentences in evidence order, by the stem rule", () => {
    expect(groundingRetryLine({ claim: 2, words: ["death"] }, E)).toBe(
      "claim 2 says 'death' but its cited sentence does not; 'death' is in 90000011:1, 90000013:1",
    );
  });

  it("AC2: names at most 3 sentences per word", () => {
    expect(groundingRetryLine({ claim: 1, words: ["asthma"] }, E)).toBe(
      "claim 1 says 'asthma' but its cited sentence does not; 'asthma' is in 90000012:2, 90000013:1, 90000014:3",
    );
  });

  it("AC3: a word in no sentence is named as one to leave out; several words each get their part", () => {
    expect(groundingRetryLine({ claim: 3, words: ["death", "sepsis"] }, E)).toBe(
      "claim 3 says 'death', 'sepsis' but its cited sentence does not; 'death' is in 90000011:1, 90000013:1; " +
        "'sepsis' is in none of the sentences above, so leave it out",
    );
  });

  it("AC4: every ID named comes from the evidence passed in", () => {
    const line = groundingRetryLine({ claim: 1, words: ["asthma", "death", "sepsis"] }, E);
    const ids = line.match(/\d{8}:\d+/g) ?? [];
    expect(ids.length).toBeGreaterThan(0);
    for (const id of ids) expect(E.map((x) => x.id)).toContain(id);
    expect(groundingRetryLine({ claim: 1, words: ["asthma"] }, [])).toBe(
      "claim 1 says 'asthma' but its cited sentence does not; 'asthma' is in none of the sentences above, so leave it out",
    );
  });
});

// Review of SPEC-021: claims dropped by grounding are skipped, and the others keep their place in the draft.
describe("checkNumbers: skipped claims", () => {
  it("skips the claim numbers given and names the rest by their place in the full list", () => {
    const claims: VerifiedClaim[] = [
      { text: "Fell 40%.", citations: [sentence("90000001:1", "Fell.")] },
      { text: "Rose 30%.", citations: [sentence("90000002:1", "Rose.")] },
    ];
    expect(checkNumbers(claims, new Set([1]))).toEqual(["claim 2 has a number not in its cited sentences: 30"]);
    expect(checkNumbers(claims, new Set([1, 2]))).toEqual([]);
  });
});

// SPEC-017 D1 (RELEASE-SPEC-017-D1-20261210): framing words, function words and one-character tokens are not asked;
// content words and direction words still are.
describe("grounding: SPEC-017 D1", () => {
  it("AC1: a claim using 'have been', 'studies' or What's ('s') passes when its sentence has every content word", () => {
    const claims = verified(
      "Studies have been reporting that what's known: statin use lowered dementia risk.",
      "Statin use lowered dementia risk in the cohort.",
    );
    expect(groundingGaps("What's the dementia risk with statin use in studies that have been reported?", claims)).toEqual([]);
  });

  it("AC1: compare, models, predicting and between are framing or function words, not asked", () => {
    const claims = verified("Models predicting stroke compared between scores.", "Scores for stroke were similar.");
    expect(groundingGaps("How do models predicting stroke compare between scores?", claims)).toEqual([]);
  });

  it("AC2: a content word the cited sentence lacks still fails", () => {
    const claims = verified("Studies have reported statins lowered dementia risk.", "Statins lowered risk.");
    expect(groundingGaps("Have studies reported statins lower dementia risk?", claims)).toEqual([{ claim: 1, words: ["dementia"] }]);
  });

  it("AC2: a direction word still fails: 'reduces' against a sentence saying 'increased'", () => {
    const claims = verified("X reduces Y.", "X increased Y.");
    expect(checkGrounding("Does X reduce Y?", claims)).toEqual(["claim 1 says 'reduces' but its cited sentence does not"]);
  });

  it("AC2: improve, better, best and good stay checked", () => {
    const claims = verified("A gave better and good results and improved outcomes, the best.", "A gave results and outcomes.");
    expect(groundingGaps("Does A improve outcomes, and is it better, good or best?", claims)).toEqual([
      { claim: 1, words: ["better", "good", "improved", "best"] },
    ]);
  });

  it("AC2: negations stay checked", () => {
    const claims = verified("No benefit was seen.", "A benefit was seen.");
    expect(groundingGaps("Is there no benefit?", claims)).toEqual([{ claim: 1, words: ["no"] }]);
  });
});

// SPEC-023 D3 to D5 (AC3 to AC5): the model's picks are checked one by one. Every sentence here is invented.
describe("checkPicks (SPEC-023)", () => {
  const P1 = sentence("90000001:1", "Matched controls had a lower rate of death.");
  const P2 = sentence("90000001:2", "Sensitivity was 79%.");
  const P3 = sentence("90000002:1", "Admissions were recorded by hand.");
  const EV = [P1, P2, P3];
  const TITLES = new Map([
    ["90000001", "Immunochemical testing for colorectal cancer"],
    ["90000002", "A registry of hospital stays"],
  ]);

  it("AC3: an unknown ID is dropped and named; the others are kept in pick order", () => {
    const r = checkPicks("What is the death rate with matched controls?", ["90000001:1", "99999999:1"], EV, TITLES);
    expect(r.kept).toEqual([P1]);
    expect(r.citationProblems).toEqual(["pick 2 is not a sentence in this search: 99999999:1"]);
    expect(r.failed).toBeNull();
  });

  // Review of SPEC-023 (D10): an unknown ID is model text, so a problem line echoes it only when it has the sentence-ID form.
  it("an unknown ID that is not in the sentence-ID form is never echoed (regression: model text in citationProblems)", () => {
    const prose = "Matched controls had a lower rate of death in this abstract";
    const r = checkPicks("death rate?", [prose, "99999999:1", "90000001:1"], EV, TITLES);
    expect(r.citationProblems).toEqual(["pick 1 is not a sentence in this search", "pick 2 is not a sentence in this search: 99999999:1"]);
    expect(r.citationProblems.join(" ")).not.toContain("Matched");
  });

  it("AC3: when every ID is unknown the picks fail on citation", () => {
    const r = checkPicks("death rate?", ["99999999:1", "99999999:2"], EV, TITLES);
    expect(r).toMatchObject({ kept: [], failed: "citation" });
    expect(r.citationProblems).toHaveLength(2);
  });

  it("AC3: no picks at all fail on citation with the line 'no sentences picked'", () => {
    expect(checkPicks("death rate?", [], EV, TITLES)).toMatchObject({ kept: [], failed: "citation", citationProblems: ["no sentences picked"] });
  });

  it("AC5: a repeated ID is kept once and is not a problem", () => {
    const r = checkPicks("death rate?", ["90000001:1", "90000001:1"], EV, TITLES);
    expect(r.kept).toEqual([P1]);
    expect(r.citationProblems).toEqual([]);
  });

  it("AC4: a pick whose sentence and title both lack every asked word is dropped and named", () => {
    const r = checkPicks("What is the death rate with matched controls?", ["90000002:1", "90000001:1"], EV, TITLES);
    expect(r.kept).toEqual([P1]);
    expect(r.relevanceProblems).toEqual(["pick 1 does not mention the question's topic"]);
    expect(r.failed).toBeNull();
  });

  it("AC4: a pick passes on its paper's title (Max's answer to SPEC-023 question 1)", () => {
    const r = checkPicks("How sensitive is immunochemical testing for colorectal cancer?", ["90000001:2"], EV, TITLES);
    expect(r.kept).toEqual([P2]);
    expect(r.relevanceProblems).toEqual([]);
  });

  it("AC4: the stem rule applies (matching / matched)", () => {
    expect(checkPicks("Does matching change anything?", ["90000001:1"], EV, new Map()).kept).toEqual([P1]);
  });

  it("AC4: when no pick is relevant the picks fail on relevance", () => {
    const r = checkPicks("What is the death rate with matched controls?", ["90000002:1"], EV, TITLES);
    expect(r).toMatchObject({ kept: [], failed: "relevance", relevanceProblems: ["pick 1 does not mention the question's topic"] });
  });

  it("AC4: a question with no asked words cannot judge relevance, so every valid pick is kept", () => {
    expect(checkPicks("What is it?", ["90000002:1", "90000001:2"], EV, TITLES).kept).toEqual([P3, P2]);
  });

  it("checks citation before relevance: an unknown ID is a citation problem, not a relevance one", () => {
    const r = checkPicks("death rate?", ["99999999:1"], EV, TITLES);
    expect(r.failed).toBe("citation");
    expect(r.relevanceProblems).toEqual([]);
  });
});

// SPEC-024 AC5: the query's framing words stay out of the answer checks.
describe("askedWords and SPEC-024 FRAMING_WORDS", () => {
  it("AC5: framing words used by the query still count as asked words", () => {
    const asked = askedWords("Is existing data on the risk of sepsis associated with mortality?");
    for (const w of ["existing", "data", "risk", "sepsis", "associated", "mortality"]) expect(asked).toContain(w);
  });
});
