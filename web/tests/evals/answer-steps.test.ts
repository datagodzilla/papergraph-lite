// ISSUE-019: the live eval keeps each answer run's diagnostics step codes (no text), so a "No answer this time." can
// be told apart (timeout, unreadable, model error) and a held-back answer shows how many attempts it took.
import { describe, expect, it } from "vitest";

import { answerStepsFrom, citationProblemsFrom, droppedClaimsFrom, missingWordsFrom, searchStepsFrom, stopReason, type QuestionRecord } from "../../e2e/answers-live/record";
import { buildSummary, runEvalAnswers } from "../../scripts/eval-answers";
import { mkdtempSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";

const search = { at: "2026-12-09T19:31:00.000Z", resultCount: 10, steps: [{ name: "input_guard", ms: 90, code: "pass" }, { name: "search", ms: 900, code: "ok" }] };
const answerOld = { at: "2026-12-09T19:20:00.000Z", resultCount: 10, steps: [{ name: "select_evidence", ms: 1, code: "ok" }, { name: "generate", ms: 5, code: "unreadable" }] };
const answerNew = { at: "2026-12-09T19:32:00.000Z", resultCount: 10, steps: [{ name: "select_evidence", ms: 1, code: "ok" }, { name: "generate", ms: 90000, code: "timeout" }] };

describe("answerStepsFrom", () => {
  it("returns the steps of the newest answer run saved at or after the click", () => {
    const raw = JSON.stringify([answerOld, search, answerNew]);
    expect(answerStepsFrom(raw, "2026-12-09T19:31:30.000Z")).toEqual(answerNew.steps);
  });

  it("ignores search runs and answer runs from before the click (an earlier question)", () => {
    expect(answerStepsFrom(JSON.stringify([answerOld, search]), "2026-12-09T19:31:30.000Z")).toBeUndefined();
  });

  it("gives undefined for missing, broken or odd storage, and drops anything that is not a code word", () => {
    expect(answerStepsFrom(null, "2026-01-01T00:00:00.000Z")).toBeUndefined();
    expect(answerStepsFrom("not json", "2026-01-01T00:00:00.000Z")).toBeUndefined();
    expect(answerStepsFrom(JSON.stringify({ a: 1 }), "2026-01-01T00:00:00.000Z")).toBeUndefined();
    const odd = { ...answerNew, steps: [{ name: "select_evidence", ms: 1, code: "ok" }, { name: "generate", ms: 3, code: "Some Free Text!" }] };
    expect(answerStepsFrom(JSON.stringify([odd]), "2026-01-01T00:00:00.000Z")).toEqual([
      { name: "select_evidence", ms: 1, code: "ok" },
      { name: "generate", ms: 3, code: "invalid" },
    ]);
  });

  it("stopReason names the last step and its code, and counts generate attempts", () => {
    expect(stopReason(answerNew.steps)).toBe("generate:timeout, 1 attempt");
    const two = [{ name: "select_evidence", ms: 1, code: "ok" }, { name: "generate", ms: 1, code: "ok" }, { name: "verify", ms: 1, code: "retry" }, { name: "generate", ms: 1, code: "ok" }, { name: "verify", ms: 1, code: "grounding" }];
    expect(stopReason(two)).toBe("verify:grounding, 2 attempts");
    expect(stopReason(undefined)).toBe("no steps saved");
  });

  // ISSUE-019: run 2 could not show why attempt 1 failed; retried steps now carry retry_<check>.
  it("stopReason also names why each earlier attempt was retried", () => {
    const steps = [
      { name: "select_evidence", ms: 1, code: "ok" },
      { name: "generate", ms: 1, code: "ok" },
      { name: "verify", ms: 1, code: "retry_citation" },
      { name: "generate", ms: 1, code: "unreadable" },
    ];
    expect(stopReason(steps)).toBe("generate:unreadable, 2 attempts (retried after citation)");
  });
});

const records: QuestionRecord[] = [
  { questionId: "Q01", question: "synthetic question one", pmids: ["90000001"], status: "no_answer", steps: answerNew.steps },
  { questionId: "Q02", question: "synthetic question two", pmids: ["90000002"], status: "answered", claims: [{ sentenceIds: ["90000002:1"] }], steps: answerOld.steps },
];

describe("the summary and the printout carry the step codes", () => {
  it("the committed summary keeps each question's step codes and still no text", () => {
    const s = buildSummary({ startedAt: "2026-12-09T19:30:00.000Z", modelId: "m", questions: records });
    expect(s.questions[0]).toMatchObject({ questionId: "Q01", steps: answerNew.steps });
    const text = JSON.stringify(s);
    expect(text).not.toContain("synthetic question");
    expect(text).not.toContain("Synthetic claim");
  });

  it("eval:answers prints the stop reason for every question that did not get an answer", async () => {
    const dir = mkdtempSync(path.join(os.tmpdir(), "answer-steps-"));
    writeFileSync(path.join(dir, "answers-2026-12-09T19-30-00Z.json"), JSON.stringify({ startedAt: "x", modelId: "m", questions: records }));
    const lines: string[] = [];
    await runEvalAnswers({ resultsDir: dir, env: {}, print: (l) => lines.push(l) });
    expect(lines).toContain("  Q01 no_answer: generate:timeout, 1 attempt");
    expect(lines.some((l) => l.startsWith("  Q02"))).toBe(false);
  });
});

// SPEC-017 D3: the words grounding named, read from the eval build's attribute, printed, and kept out of the summary.
describe("missing grounding words (SPEC-017 D3)", () => {
  it("missingWordsFrom reads the space-separated attribute and drops anything that is not a word", () => {
    expect(missingWordsFrom("have been s")).toEqual(["have", "been", "s"]);
    expect(missingWordsFrom(null)).toBeUndefined();
    expect(missingWordsFrom("")).toBeUndefined();
    expect(missingWordsFrom("ok <script> x")).toEqual(["ok", "x"]);
  });

  it("eval:answers prints the words after the stop reason; the committed summary leaves them out", async () => {
    const held: QuestionRecord[] = [
      { questionId: "Q03", question: "synthetic question three", pmids: [], status: "held_back", check: "grounding", steps: answerNew.steps, missingWords: ["have", "been"] },
    ];
    const s = buildSummary({ startedAt: "x", modelId: "m", questions: held });
    expect(JSON.stringify(s)).not.toContain("been");
    const dir = mkdtempSync(path.join(os.tmpdir(), "answer-words-"));
    writeFileSync(path.join(dir, "answers-2026-12-10T05-00-00Z.json"), JSON.stringify({ startedAt: "x", modelId: "m", questions: held }));
    const lines: string[] = [];
    await runEvalAnswers({ resultsDir: dir, env: {}, print: (l) => lines.push(l) });
    expect(lines).toContain("  Q03 held_back:grounding: generate:timeout, 1 attempt; missing words: have, been");
  });
});

// SPEC-021 D7 (AC7): answers with dropped claims keep the count; the summary counts them and holds no text.
describe("dropped claims in the eval (SPEC-021)", () => {
  const dropped: QuestionRecord[] = [
    { questionId: "Q01", question: "synthetic question one", pmids: ["90000001"], status: "answered", claims: [{ sentenceIds: ["90000001:1"] }], droppedClaims: 2, missingWords: ["have", "been"] },
    { questionId: "Q02", question: "synthetic question two", pmids: ["90000002"], status: "answered", claims: [{ sentenceIds: ["90000002:1"] }], droppedClaims: 0 },
    { questionId: "Q03", question: "synthetic question three", pmids: ["90000003"], status: "answered", claims: [{ sentenceIds: ["90000003:1"] }] },
  ];

  it("droppedClaimsFrom reads a whole non-negative number and nothing else", () => {
    expect(droppedClaimsFrom("2")).toBe(2);
    expect(droppedClaimsFrom("0")).toBe(0);
    expect(droppedClaimsFrom(null)).toBeUndefined();
    expect(droppedClaimsFrom("")).toBeUndefined();
    expect(droppedClaimsFrom("-1")).toBeUndefined();
    expect(droppedClaimsFrom("1.5")).toBeUndefined();
    expect(droppedClaimsFrom("2 words")).toBeUndefined();
  });

  it("the summary counts answeredWithDrops and keeps each count, with no question, claim or word text", () => {
    const s = buildSummary({ startedAt: "x", modelId: "m", questions: dropped });
    expect(s.counts).toMatchObject({ answered: 3, answeredWithDrops: 1 });
    expect(s.questions[0]).toMatchObject({ questionId: "Q01", droppedClaims: 2 });
    expect(s.questions[2]).not.toHaveProperty("droppedClaims");
    const text = JSON.stringify(s);
    expect(text).not.toContain("synthetic question");
    expect(text).not.toContain("Synthetic claim");
    expect(text).not.toContain("been");
  });

  it("eval:answers prints dropped N and the words for each answer that lost claims, and nothing for the others", async () => {
    const dir = mkdtempSync(path.join(os.tmpdir(), "answer-drops-"));
    writeFileSync(path.join(dir, "answers-2026-12-10T05-00-00Z.json"), JSON.stringify({ startedAt: "x", modelId: "m", questions: dropped }));
    const lines: string[] = [];
    await runEvalAnswers({ resultsDir: dir, env: {}, print: (l) => lines.push(l) });
    expect(lines).toContain("1 of 3 answers dropped claims");
    expect(lines).toContain("  Q01 answered: dropped 2; missing words: have, been");
    expect(lines.some((l) => l.startsWith("  Q02") || l.startsWith("  Q03"))).toBe(false);
  });
});

// SPEC-022 D7 (AC7): a citation hold-back keeps its problem lines in the results file and the printout, never the summary.
describe("citation problems in the eval (SPEC-022)", () => {
  const held: QuestionRecord[] = [
    { questionId: "Q07", question: "synthetic question seven", pmids: ["90000007"], status: "held_back", check: "citation", citationProblems: ["claim 2 cites sentence(s) not found in this search: 99999999:1"] },
    { questionId: "Q08", question: "synthetic question eight", pmids: ["90000008"], status: "answered", claims: [{ sentenceIds: ["90000008:1"] }], droppedClaims: 0 },
  ];

  it("citationProblemsFrom splits on ' | ', keeps plain problem lines and drops anything else", () => {
    expect(citationProblemsFrom("claim 1 cites no sentence | claim 2 cites sentence(s) not found in this search: 90000001:3, 99999999:1")).toEqual([
      "claim 1 cites no sentence",
      "claim 2 cites sentence(s) not found in this search: 90000001:3, 99999999:1",
    ]);
    expect(citationProblemsFrom(null)).toBeUndefined();
    expect(citationProblemsFrom("")).toBeUndefined();
    expect(citationProblemsFrom("<script>x</script> | no claims")).toEqual(["no claims"]);
    // Review of SPEC-022: a line with characters outside the plain set keeps its claim number instead of vanishing.
    expect(citationProblemsFrom("claim 3 cites sentence(s) not found in this search: 9000_0001#2")).toEqual([
      "claim 3: problem not recorded (unexpected characters)",
    ]);
  });

  it("the summary keeps its shape and holds no problem text", () => {
    const s = buildSummary({ startedAt: "x", modelId: "m", questions: held });
    expect(s.questions[0]).not.toHaveProperty("citationProblems");
    expect(JSON.stringify(s)).not.toContain("cites");
  });

  it("eval:answers prints the problem lines for a citation hold-back", async () => {
    const dir = mkdtempSync(path.join(os.tmpdir(), "answer-citation-"));
    writeFileSync(path.join(dir, "answers-2026-12-10T12-00-00Z.json"), JSON.stringify({ startedAt: "x", modelId: "m", questions: held }));
    const lines: string[] = [];
    await runEvalAnswers({ resultsDir: dir, env: {}, print: (l) => lines.push(l) });
    expect(lines.some((l) => l.startsWith("  Q07 held_back:citation") && l.endsWith("; citation problems: claim 2 cites sentence(s) not found in this search: 99999999:1"))).toBe(true);
  });
});

// ISSUE-019 row 25: Q02 failed with search_failed in the second run of every pair, and the record kept no steps.
// A failed search now keeps the search run's step codes, so the cause (PubMed error, slow search) can be named.
describe("searchStepsFrom (regression: search_failed records no cause)", () => {
  const searchErr = { at: "2026-12-10T12:11:00.000Z", resultCount: 0, steps: [{ name: "input_guard", ms: 2, code: "pass" }, { name: "search", ms: 61000, code: "pubmed_unavailable" }] };

  it("returns the steps of the newest search run saved at or after the question was sent", () => {
    const raw = JSON.stringify([search, answerNew, searchErr]);
    expect(searchStepsFrom(raw, "2026-12-10T12:10:30.000Z")).toEqual(searchErr.steps);
  });

  it("ignores answer runs and search runs from before the question", () => {
    expect(searchStepsFrom(JSON.stringify([search, answerNew]), "2026-12-10T12:10:30.000Z")).toBeUndefined();
    expect(searchStepsFrom(JSON.stringify([answerNew]), "2026-01-01T00:00:00.000Z")).toBeUndefined();
  });

  it("gives undefined for broken storage and drops anything that is not a code word", () => {
    expect(searchStepsFrom("not json", "2026-01-01T00:00:00.000Z")).toBeUndefined();
    const odd = { ...searchErr, steps: [{ name: "search", ms: 5, code: "Free text!" }] };
    expect(searchStepsFrom(JSON.stringify([odd]), "2026-01-01T00:00:00.000Z")).toEqual([{ name: "search", ms: 5, code: "invalid" }]);
  });

  it("stopReason names the search step that failed", () => {
    expect(stopReason(searchErr.steps)).toMatch(/^search:pubmed_unavailable/);
  });
});
