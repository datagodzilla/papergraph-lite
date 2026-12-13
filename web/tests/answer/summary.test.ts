import { describe, expect, it } from "vitest";
import { KIND_ORDER, type AnswerFindings, type FindingGroup, type QuoteFindings } from "@/lib/answer/findings";
import { SUMMARY_LABEL, answerSummary } from "@/lib/answer/summary";
import type { Metric } from "@/lib/evidence/metrics";

let seq = 0;
function metric(kind: Metric["kind"], value: number, unit: Metric["unit"] = null): Metric {
  return { kind, value, unit, interval: null, raw: String(value), sentenceId: "x" };
}
function quote(pmid: string, metrics: Metric[] = []): QuoteFindings {
  seq += 1;
  return { sentenceId: `${pmid}-s${seq}`, pmid, metrics };
}
function group(kind: Metric["kind"], quotes: number, low: number, high: number, unit: Metric["unit"] = null): FindingGroup {
  return { kind, unit, quotes, low, high };
}

describe("answerSummary (SPEC-030 D3, S3)", () => {
  it("labels itself as written by code", () => {
    expect(SUMMARY_LABEL).toBe("Summary written by code from the scores in the quoted sentences, not by the AI model.");
  });

  it("writes one sentence per kind, in order, with the closing sentence", () => {
    const f: AnswerFindings = {
      quotes: [
        quote("90000001", [metric("hr", 0.79)]),
        quote("90000002", [metric("n", 412000), metric("follow_up", 9.4, "years")]),
        quote("90000003", [metric("or", 0.81)]),
        quote("90000004"),
      ],
      groups: [group("hr", 1, 0.79, 0.79), group("or", 1, 0.81, 0.81), group("n", 1, 412000, 412000), group("follow_up", 1, 9.4, 9.4, "years")],
    };
    expect(answerSummary(f, 64)).toBe(
      "The model quoted 4 sentences from 4 of the 64 papers listed. One quoted sentence reports a hazard ratio of 0.79. One quoted sentence reports an odds ratio of 0.81. One quoted sentence reports a sample size of 412,000. One quoted sentence reports a follow-up of 9.4 years. One quoted sentence reports no score. Each kind of score is reported separately, and none are combined.",
    );
  });

  it("gives a range across quotes, with one paper", () => {
    const f: AnswerFindings = {
      quotes: [quote("90000001", [metric("hr", 0.79)]), quote("90000001", [metric("hr", 0.85)])],
      groups: [group("hr", 2, 0.79, 0.85)],
    };
    expect(answerSummary(f, 12)).toBe(
      "The model quoted 2 sentences from 1 of the 12 papers listed. 2 quoted sentences report a hazard ratio, from 0.79 to 0.85.",
    );
  });

  it("gives a single value when all values are equal", () => {
    const f: AnswerFindings = {
      quotes: [quote("90000001", [metric("hr", 0.79)]), quote("90000002", [metric("hr", 0.79)])],
      groups: [group("hr", 2, 0.79, 0.79)],
    };
    expect(answerSummary(f, 12).endsWith("2 quoted sentences report a hazard ratio of 0.79.")).toBe(true);
  });

  it("gives a range from one quote with two values", () => {
    const f: AnswerFindings = {
      quotes: [quote("90000001", [metric("hr", 0.7), metric("hr", 0.9)])],
      groups: [group("hr", 1, 0.7, 0.9)],
    };
    expect(answerSummary(f, 5)).toBe(
      "The model quoted 1 sentence from 1 of the 5 papers listed. One quoted sentence reports a hazard ratio, from 0.7 to 0.9.",
    );
  });

  it("writes the follow-up unit once after the high end", () => {
    const f: AnswerFindings = {
      quotes: [quote("90000001", [metric("follow_up", 1, "years")]), quote("90000002", [metric("follow_up", 3, "years")])],
      groups: [group("follow_up", 2, 1, 3, "years")],
    };
    expect(answerSummary(f, 9)).toContain("2 quoted sentences report a follow-up, from 1 to 3 years.");
  });

  it("writes a follow-up of exactly 1 in the singular, and keeps a range's unit plural (M1)", () => {
    const one: AnswerFindings = { quotes: [quote("90000001", [metric("follow_up", 1, "years")])], groups: [group("follow_up", 1, 1, 1, "years")] };
    expect(answerSummary(one, 3)).toContain("One quoted sentence reports a follow-up of 1 year.");
    expect(answerSummary(one, 3)).not.toContain("1 years");
    const month: AnswerFindings = { quotes: [quote("90000001", [metric("follow_up", 1, "months")])], groups: [group("follow_up", 1, 1, 1, "months")] };
    expect(answerSummary(month, 3)).toContain("a follow-up of 1 month.");
    const range: AnswerFindings = {
      quotes: [quote("90000001", [metric("follow_up", 1, "years")]), quote("90000002", [metric("follow_up", 3, "years")])],
      groups: [group("follow_up", 2, 1, 3, "years")],
    };
    expect(answerSummary(range, 9)).toContain("from 1 to 3 years.");
  });

  it("keeps follow-up units apart and closes with the separate-kinds sentence", () => {
    const f: AnswerFindings = {
      quotes: [quote("90000001", [metric("follow_up", 6, "months")]), quote("90000002", [metric("follow_up", 2, "years")])],
      groups: [group("follow_up", 1, 6, 6, "months"), group("follow_up", 1, 2, 2, "years")],
    };
    const s = answerSummary(f, 9);
    expect(s).toContain("One quoted sentence reports a follow-up of 6 months.");
    expect(s).toContain("One quoted sentence reports a follow-up of 2 years.");
    expect(s.endsWith("Each kind of score is reported separately, and none are combined.")).toBe(true);
  });

  it("says so when no quote reports a score", () => {
    const f: AnswerFindings = { quotes: [quote("90000001")], groups: [] };
    expect(answerSummary(f, 1)).toBe(
      "The model quoted 1 sentence from 1 of the 1 paper listed. None of the quoted sentences reports a score.",
    );
  });

  it("counts several no-score quotes and skips the closing sentence for one group", () => {
    const f: AnswerFindings = {
      quotes: [quote("90000001", [metric("auc", 0.71)]), quote("90000002"), quote("90000003"), quote("90000004")],
      groups: [group("auc", 1, 0.71, 0.71)],
    };
    const s = answerSummary(f, 20);
    expect(s).toContain("One quoted sentence reports an AUC of 0.71. 3 quoted sentences report no score.");
    expect(s).not.toContain("Each kind");
  });

  it("returns an empty string for no quotes", () => {
    expect(answerSummary({ quotes: [], groups: [] }, 10)).toBe("");
  });

  it("never states a direction or an effect (AC4)", () => {
    const banned = ["reduce", "increase", "lower", "higher", "improve", "worse", "benefit", "harm", "protect", "effect", "significant", "associated", "cause", "risk of", "better"];
    const values: Record<Metric["kind"], [number, Metric["unit"]]> = {
      auc: [0.71, null], hr: [0.79, null], or: [0.81, null], rr: [1.2, null], n: [412000, null], follow_up: [9.4, "years"],
    };
    for (let mask = 1; mask < 1 << KIND_ORDER.length; mask++) {
      const kinds = KIND_ORDER.filter((_, i) => mask & (1 << i));
      const quotes = [...kinds.map((k, i) => quote(`9000010${i}`, [metric(k, values[k][0], values[k][1])])), quote("90000199")];
      const groups = kinds.map((k) => group(k, 1, values[k][0], values[k][0], values[k][1]));
      const s = answerSummary({ quotes, groups }, 30).toLowerCase();
      for (const w of banned) expect(s, `${w} in ${kinds.join(",")}`).not.toContain(w);
    }
  });
});
