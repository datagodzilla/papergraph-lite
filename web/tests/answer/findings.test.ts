import { describe, expect, it } from "vitest";

import { KIND_ORDER, answerFindings } from "@/lib/answer/findings";
import type { VerifiedClaim } from "@/lib/answer/types";
import { extractMetrics } from "@/lib/evidence/metrics";
import type { EvidenceSentence } from "@/lib/evidence/sentences";

function sent(text: string, n = 1, pmid = "90000001"): EvidenceSentence {
  return { id: `${pmid}:${n}`, pmid, section: null, text };
}
const claim = (s: EvidenceSentence): VerifiedClaim => ({ text: s.text, citations: [s] });

describe("answerFindings (SPEC-030 D1, D2)", () => {
  it("reads each quoted sentence on its own (AC1)", () => {
    // The SPEC-010 D8(d) carry case: sentence 2 has a value only because sentence 1 named the kind.
    const a = sent("Mortality was higher with drug A (HR, 1.42; 95% CI, 1.20-1.68).", 1, "90000002");
    const b = sent("Readmission was also higher (1.25; 1.05-1.49).", 2, "90000002");
    expect(extractMetrics([a, b]).some((m) => m.sentenceId === b.id)).toBe(true);
    const f = answerFindings([claim(a), claim(b)]);
    expect(f.quotes.map((q) => q.sentenceId)).toEqual([a.id, b.id]);
    expect(f.quotes[0].metrics.map((m) => m.kind)).toEqual(["hr"]);
    expect(f.quotes[1].metrics).toEqual([]);
  });

  it("counts a quote once per kind and spans every value (AC2, S3)", () => {
    const s = sent("HR 0.7 (95% CI 0.6-0.8) in men and HR 0.9 (95% CI 0.8-1.0) in women");
    const f = answerFindings([claim(s)]);
    expect(f.groups).toEqual([{ kind: "hr", unit: null, quotes: 1, low: 0.7, high: 0.9 }]);
  });

  it("uses point values, never interval bounds, and never sums (AC2)", () => {
    const f = answerFindings([
      claim(sent("HR 0.79 (0.72–0.87) in the first cohort.", 1, "90000003")),
      claim(sent("HR 0.85 (0.80–0.91) in the second cohort.", 1, "90000004")),
    ]);
    expect(f.groups).toEqual([{ kind: "hr", unit: null, quotes: 2, low: 0.79, high: 0.85 }]);
  });

  it("groups follow-up by unit and never converts (S3)", () => {
    const f = answerFindings([
      claim(sent("Median follow-up of 2 years.", 1, "90000005")),
      claim(sent("Median follow-up of 6 months.", 1, "90000006")),
    ]);
    expect(f.groups).toEqual([
      { kind: "follow_up", unit: "months", quotes: 1, low: 6, high: 6 },
      { kind: "follow_up", unit: "years", quotes: 1, low: 2, high: 2 },
    ]);
  });

  it("orders groups AUC, HR, OR, RR, n, follow-up", () => {
    expect(KIND_ORDER).toEqual(["auc", "hr", "or", "rr", "n", "follow_up"]);
    const f = answerFindings([
      claim(sent("Median follow-up of 2 years.", 1, "90000007")),
      claim(sent("RR: 0.85", 1, "90000008")),
      claim(sent("a total of 1,200 patients", 1, "90000009")),
      claim(sent("OR=1.45, 95% confidence interval 1.1-1.9", 1, "90000010")),
      claim(sent("HR 0.79 (0.72–0.87)", 1, "90000011")),
      claim(sent("AUC 0.71 (95% CI 0.69-0.73)", 1, "90000012")),
    ]);
    expect(f.groups.map((g) => g.kind)).toEqual(["auc", "hr", "or", "rr", "n", "follow_up"]);
  });

  it("lists a quote with no score with an empty metrics list", () => {
    const s = sent("Readmission fell in matched controls.");
    expect(answerFindings([claim(s)])).toEqual({
      quotes: [{ sentenceId: s.id, pmid: s.pmid, metrics: [] }],
      groups: [],
    });
  });
});
