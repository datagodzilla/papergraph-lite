import { describe, expect, it } from "vitest";

import { formatReplay, parseReplayItems, replay, type ReplayItem } from "@/lib/answer/summary-replay";
import type { EvidenceSentence } from "@/lib/evidence/sentences";

// Synthetic items only (SPEC-002 D7). The real graded set stays outside the repo (SPEC-032 D1).
const MARK = "Zorblatt";
const A: EvidenceSentence = { id: "90000001:1", pmid: "90000001", section: null, text: `${MARK} mortality was lower with statins (HR 0.79; 95% CI 0.70-0.89).` };
const B: EvidenceSentence = { id: "90000002:1", pmid: "90000002", section: null, text: "Mortality was lower with statins (HR 0.85; 95% CI 0.80-0.91)." };

function item(grade: ReplayItem["grade"], text: string, ids: string[], questionId = "Q01"): ReplayItem {
  return { questionId, model: "m", question: "statins mortality?", evidence: [A, B], titles: {}, sentence: { text, sentenceIds: ids }, grade };
}

const passS = item("S", `${MARK} mortality was lower with statins (HR 0.79; 95% CI 0.70-0.89).`, [A.id]);
const passS2 = item("S", `Two studies found ${MARK} mortality was lower with statins (HR 0.79 and HR 0.85).`, [A.id, B.id]);
const failS = item("S", `${MARK} mortality was lower in children.`, [A.id]);
const failU = item("U", `${MARK} mortality was lower with statins (HR 0.85).`, [A.id]);
const passU = item("U", `${MARK} mortality was lower with statins.`, [A.id]);
const offO = item("O", `${MARK} mortality was lower with statins.`, [A.id]);
const noG = item("G", `${MARK} mortality was lower with statins.`, []);

describe("replay (SPEC-032 D1, AC1)", () => {
  it("counts passes per grade, rule failures, and passing sentences with two or more citations", () => {
    const r = replay([passS, passS2, failS, failU, offO, noG]);
    expect(r.total).toBe(6);
    expect(r.asWritten.byGrade).toEqual({
      S: { total: 3, passed: 2 },
      U: { total: 1, passed: 0 },
      O: { total: 1, passed: 1 },
      G: { total: 1, passed: 0 },
    });
    expect(r.asWritten.ruleFailures[1]).toBe(1);
    expect(r.asWritten.ruleFailures[2]).toBe(1);
    // failS, and noG: a sentence that cites nothing has no source words, so it fails rule 4 as well as rule 1.
    expect(r.asWritten.ruleFailures[4]).toBe(2);
    expect(r.asWritten.passedMultiCited).toBe(1);
  });

  it("gate: fails when any unsupported sentence passes", () => {
    const many = Array.from({ length: 15 }, () => passS);
    expect(replay([...many, failU]).gate).toEqual({ pass: true, unsupportedPassed: 0, supportedPassed: 15 });
    expect(replay([...many, passU]).gate.pass).toBe(false);
  });

  it("gate: fails when fewer than 15 supported sentences pass", () => {
    const fourteen = Array.from({ length: 14 }, () => passS);
    expect(replay([...fourteen, failU]).gate).toEqual({ pass: false, unsupportedPassed: 0, supportedPassed: 14 });
  });

  it("reports variant V1 separately, without changing the gate", () => {
    const titled: ReplayItem = { ...item("S", "Mortality was lower with statins in the trial cohort.", [B.id]), titles: { "90000002": "A cohort trial" } };
    const r = replay([titled]);
    expect(r.asWritten.byGrade.S.passed).toBe(1);
    expect(r.v1.byGrade.S.passed).toBe(0);
    expect(r.gate.supportedPassed).toBe(1);
  });

  it("the printed report holds counts only, never sentence text, IDs or titles", () => {
    const out = formatReplay(replay([passS, passS2, failS, failU, offO, noG]));
    expect(out).not.toContain(MARK);
    expect(out).not.toContain("90000001");
    expect(out).toMatch(/Gate \(D1\): (PASS|FAIL)/);
    expect(out).toContain("V1");
  });
});

describe("parseReplayItems", () => {
  it("accepts the documented shape", () => {
    expect(parseReplayItems(JSON.parse(JSON.stringify([passS])))).toHaveLength(1);
  });

  it("rejects a bad grade, a missing sentence and a non-list", () => {
    expect(() => parseReplayItems([{ ...passS, grade: "X" }])).toThrow();
    expect(() => parseReplayItems([{ ...passS, sentence: undefined }])).toThrow();
    expect(() => parseReplayItems({})).toThrow();
  });

  it("never puts item text in its error message", () => {
    try {
      parseReplayItems([{ ...passS, grade: "X" }]);
    } catch (e) {
      expect(String(e)).not.toContain(MARK);
    }
  });
});
