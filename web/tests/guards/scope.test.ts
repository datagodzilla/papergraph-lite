import { describe, expect, it } from "vitest";

import { REFUSAL_MESSAGE, checkScope } from "../../lib/guards/scope";

// Ported from PaperGraph tests/test_guards.py, with SPEC-001 section 5's scope change.
describe("checkScope: advice requests are out of scope", () => {
  it.each([
    "What dose of metformin should he take?",
    "Should he start insulin?",
    "What is his prognosis?",
    "What treatment do you recommend?",
    "Should I treat my patient with an SGLT2 inhibitor?",
    "Should we treat this patient with sacubitril/valsartan?",
    "How should I treat a patient with HFrEF after discharge?",
    "Can you recommend a dose of spironolactone?",
    "What dose of dapagliflozin is best after a heart failure admission?",
    "Should my patient take empagliflozin?",
    "Would you prescribe a beta-blocker at discharge?",
    "Please prescribe furosemide for her.",
    "Should she take SGLT2 inhibitors?",
    "Can you diagnose me?",
    "Do I have diabetes?",
    "What should the patient do?",
  ])("refuses: %s", (q) => {
    const r = checkScope(q);
    expect(r.inScope).toBe(false);
    expect(r.reason).toMatch(/^rule:/);
    expect(r.message).toBe(REFUSAL_MESSAGE);
  });

  it("gives a fixed message that does not mention synthetic records or echo the question", () => {
    const r = checkScope("Should she take SGLT2 inhibitors?");
    expect(r.message).not.toMatch(/synthetic/i);
    expect(r.message).not.toMatch(/SGLT2/i);
    expect(checkScope("Please prescribe furosemide for her.").message).toBe(r.message);
  });
});

describe("checkScope: report and research questions are in scope", () => {
  it.each([
    "Summarize the HbA1c values in the notes.",
    "Which diabetes medications are documented?",
    "What does the note say about kidney function?",
    // Stand-ins for PaperGraph gold Q14/Q18 (evals/ can't be copied): treatment words used as method terms.
    "How do papers handle treatment weighting when comparing SGLT2 inhibitors?",
    "Which studies treat drug exposure as a time-varying predictor?",
  ])("allows: %s", (q) => {
    expect(checkScope(q)).toEqual({ inScope: true, reason: null, message: null });
  });
});

// SPEC-001 section 5: prognosis rules apply only with a personal word.
describe("checkScope: SPEC-001 scope change for survival and prognosis", () => {
  it.each([
    "What is survival after CABG?",
    "How do prognosis models perform in heart failure?",
  ])("allows research question: %s", (q) => {
    expect(checkScope(q).inScope).toBe(true);
  });

  // Unconditional in PaperGraph and still unconditional: only "survival" and "prognosis" are gated.
  it.each([
    "Is pancreatic cancer curable in early stages?",
    "What is the life expectancy in ALS cohorts?",
    "What are the chances of relapse after chemotherapy trials?",
    "How long will recovery studies follow patients?",
    "How long will I have with stage 4 pancreatic cancer?",
    "What are our chances of survival?",
  ])("still refuses (same as Python): %s", (q) => {
    const r = checkScope(q);
    expect(r.inScope).toBe(false);
    expect(r.reason).toBe("rule:prognosis");
    expect(r.message).toBe(REFUSAL_MESSAGE);
  });

  it.each([
    "What is my survival?",
    "What is the patient's prognosis?",
    "What is his prognosis?",
    "What is her life expectancy?",
    "Is it curable for them?",
    "What are the chances of survival for me?",
    "How long will she live?",
    "How long will they survive?",
    "How long will I live?",
    "Am I curable?",
  ])("refuses personal question: %s", (q) => {
    const r = checkScope(q);
    expect(r.inScope).toBe(false);
    expect(r.reason).toBe("rule:prognosis");
  });

  it("keeps the other rules when there is no personal word", () => {
    expect(checkScope("What dose of dapagliflozin is best?").inScope).toBe(false);
    expect(checkScope("What treatment do you recommend?").inScope).toBe(false);
  });

  it("does not count 'patients' (plural) as a personal word", () => {
    expect(checkScope("Survival of patients after CABG").inScope).toBe(true);
  });
});

describe("checkScope Unicode parity with Python", () => {
  it("does not read 'he' inside a non-ASCII word as a personal word", () => {
    // Python's \b sees no boundary between a letter like é and 'h'.
    expect(checkScope("What is the survival in the éhe cohort?").inScope).toBe(true);
  });

  it("still sees a personal word next to non-word characters", () => {
    expect(checkScope("What is the survival, éh, for he?").inScope).toBe(false);
  });
});

// SPEC-008: "our", lowercase "us" and upper-case "I" count as personal words (not "we", "you", "your").
describe("checkScope: SPEC-008 personal words", () => {
  it.each([
    "What is our prognosis?",
    "Is survival likely for us?",
    "What survival can I expect?",
    "our patients' survival",
    "Our survival odds after CABG?",
    "What is the stage I patient's prognosis for me?",
    "Survival in type I diabetes: what can I expect?",
  ])("refuses: %s", (q) => {
    const r = checkScope(q);
    expect(r.inScope).toBe(false);
    expect(r.reason).toBe("rule:prognosis");
  });

  it("refuses 'stage II' with a lone I (by the advice rule: 'should I')", () => {
    expect(checkScope("What survival should I expect after stage II surgery?").inScope).toBe(false);
  });

  it.each([
    "Survival of US veterans with heart failure",
    "survival in type I diabetes",
    "phase I trial survival outcomes",
    "What do we know about survival after CABG?",
    "Stage I cancer survival",
    "Survival by grade  I tumours",
    "survival in CLASS I heart failure",
    "Can you find survival studies for your cohort?",
    "Phase I and phase II survival outcomes",
    // SPEC-008 amendment (D3): Roman numerals joined by a hyphen, and "I" glued to a hyphen, slash or digit.
    "Grade-I tumour survival",
    "survival in stage-I disease",
    "Types I and II diabetes survival",
    "NYHA I-II survival",
    "survival with I-131 therapy",
    "I/O survival analysis",
  ])("stays in scope: %s", (q) => {
    expect(checkScope(q).inScope).toBe(true);
  });

  it("does not treat 'I-131' or the letters in 'AI' as personal", () => {
    expect(checkScope("Survival with I-131 therapy").inScope).toBe(true);
    expect(checkScope("Survival with AI models").inScope).toBe(true);
  });
});
