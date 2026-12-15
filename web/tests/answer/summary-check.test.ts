import { describe, expect, it } from "vitest";

import { checkSummary, summaryRuleFailures, type SummaryContext } from "@/lib/answer/summary-check";
import type { EvidenceSentence } from "@/lib/evidence/sentences";

// Synthetic sentences only (SPEC-002 D7); the PMIDs are made up.
function sent(text: string, n = 1, pmid = "90000001"): EvidenceSentence {
  return { id: `${pmid}:${n}`, pmid, section: null, text };
}

const A = sent("Mortality was lower with statins (HR 0.79; 95% CI 0.70-0.89).", 1, "90000001");
const B = sent("Mortality was lower with statins in the second cohort (HR 0.85; 95% CI 0.80-0.91).", 1, "90000002");
const ODDS = sent("Odds of mortality with statins: OR 0.79 (95% CI 0.70-0.89).", 1, "90000003");
const ADULTS = sent("Mortality was 12% in adults given statins.", 1, "90000004");
const LINKED = sent("Statins were linked with mortality in adults.", 1, "90000005");

function ctx(question: string, quoted: EvidenceSentence[], titles: Record<string, string> = {}): SummaryContext {
  return { question, quoted, titles };
}

describe("summaryRuleFailures (SPEC-032 D4, AC2)", () => {
  it("rule 1: a sentence that cites nothing fails", () => {
    expect(summaryRuleFailures({ text: "Mortality was lower with statins.", sentenceIds: [] }, ctx("statins?", [A]))).toContain(1);
  });

  it("rule 1: a cited ID that is not a quoted sentence fails", () => {
    const r = summaryRuleFailures({ text: "Mortality was lower with statins.", sentenceIds: ["90000009:1"] }, ctx("statins?", [A]));
    expect(r).toContain(1);
  });

  it("rule 2: a number moved from another paper fails", () => {
    const r = summaryRuleFailures(
      { text: "Mortality was lower with statins (HR 0.85; 95% CI 0.80-0.91).", sentenceIds: [A.id] },
      ctx("statins mortality?", [A, B]),
    );
    expect(r).toContain(2);
  });

  it("rule 3: an odds ratio relabelled as a hazard ratio fails, even when every number is in the source", () => {
    const r = summaryRuleFailures(
      { text: "Mortality with statins: hazard ratio 0.79 (95% CI 0.70-0.89).", sentenceIds: [ODDS.id] },
      ctx("What is the hazard ratio of mortality with statins?", [ODDS]),
    );
    expect(r).toEqual([3]);
  });

  it("rule 4: a population word the cited sentence lacks fails", () => {
    const r = summaryRuleFailures(
      { text: "Mortality was 12% in children given statins.", sentenceIds: [ADULTS.id] },
      ctx("statins mortality?", [ADULTS]),
    );
    expect(r).toContain(4);
  });

  it("rule 5: a direction word the cited sentence lacks fails, even when the question has it", () => {
    const r = summaryRuleFailures(
      { text: "Statins reduce mortality in adults.", sentenceIds: [LINKED.id] },
      ctx("Do statins reduce mortality?", [LINKED]),
    );
    expect(r).toEqual([5]);
  });

  it("rule 5: the phrase 'risk of' fails when the cited sentence lacks it", () => {
    const r = summaryRuleFailures(
      { text: "Statins were linked with the risk of mortality in adults.", sentenceIds: [LINKED.id] },
      ctx("What is the risk of mortality with statins?", [LINKED]),
    );
    expect(r).toContain(5);
  });

  it("rule 6: advice wording fails", () => {
    const r = summaryRuleFailures(
      { text: "Statins were linked with mortality in adults; we recommend statins.", sentenceIds: [LINKED.id] },
      ctx("recommend statins mortality adults?", [LINKED]),
    );
    expect(r).toContain(6);
  });

  it("reports every rule that fails, in rule order", () => {
    const r = summaryRuleFailures({ text: "We recommend statins for children (HR 0.5).", sentenceIds: [] }, ctx("statins?", [A]));
    expect(r).toEqual([...r].sort((x, y) => x - y));
    expect(r).toEqual(expect.arrayContaining([1, 6]));
  });
});

describe("summaryRuleFailures: sentences that pass (SPEC-032 D4, AC3)", () => {
  it("restating one quote's score with the same kind and value passes", () => {
    const r = summaryRuleFailures(
      { text: "One study reported mortality was lower with statins (HR 0.79; 95% CI 0.70-0.89).", sentenceIds: [A.id] },
      ctx("Do statins lower mortality?", [A, B]),
    );
    expect(r).toEqual([]);
  });

  it("a sentence drawing on two quotes passes when each number is in a cited sentence", () => {
    const r = summaryRuleFailures(
      { text: "Two studies found mortality was lower with statins (HR 0.79 and HR 0.85).", sentenceIds: [A.id, B.id] },
      ctx("statins mortality?", [A, B]),
    );
    expect(r).toEqual([]);
  });

  it("sentence IDs written in the text are not read as numbers", () => {
    const r = summaryRuleFailures(
      { text: `Mortality was lower with statins [${A.id}].`, sentenceIds: [A.id] },
      ctx("statins mortality?", [A]),
    );
    expect(r).toEqual([]);
  });
});

describe("rule 4 sources (SPEC-032 N3)", () => {
  const S = sent("Mortality was lower in the treated group.", 1, "90000006");
  const s = { text: "Mortality was lower in the statin group.", sentenceIds: [S.id] };

  it("as written: a word from the cited paper's title passes", () => {
    expect(summaryRuleFailures(s, ctx("mortality?", [S], { "90000006": "Statin use and mortality" }))).toEqual([]);
  });

  it("variant V1: only cited sentences count, so the title word fails", () => {
    const c = { ...ctx("mortality?", [S], { "90000006": "Statin use and mortality" }), sources: "cited" as const };
    expect(summaryRuleFailures(s, c)).toContain(4);
  });

  it("variant V1: a question word the cited sentence lacks fails", () => {
    const c = { ...ctx("Does statin use lower mortality?", [S]), sources: "cited" as const };
    expect(summaryRuleFailures(s, c)).toContain(4);
  });

  it("reporting words need no source; negations do", () => {
    expect(summaryRuleFailures({ text: "The authors reported mortality was lower in the treated group.", sentenceIds: [S.id] }, ctx("mortality?", [S]))).toEqual([]);
    expect(summaryRuleFailures({ text: "Mortality was not lower in the treated group.", sentenceIds: [S.id] }, ctx("mortality?", [S]))).toContain(4);
  });
});

describe("checkSummary (SPEC-032 D4, D6)", () => {
  it("drops failing sentences, keeps the rest in order, and records the rules", () => {
    const good = { text: "Mortality was lower with statins (HR 0.79; 95% CI 0.70-0.89).", sentenceIds: [A.id] };
    const bad = { text: "Mortality was lower with statins (0.85).", sentenceIds: [A.id] };
    const out = checkSummary([bad, good], ctx("statins mortality?", [A, B]));
    expect(out.kept).toEqual([good]);
    expect(out.dropped).toEqual([{ index: 0, rules: [2] }]);
  });

  it("returns nothing kept when every sentence fails", () => {
    const out = checkSummary([{ text: "x", sentenceIds: [] }], ctx("statins?", [A]));
    expect(out.kept).toEqual([]);
    expect(out.dropped).toHaveLength(1);
  });
});
