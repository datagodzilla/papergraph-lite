// T-023: the pieces of the live answer eval that can be tested without a browser or a model: reading the page's
// outcome, the results file, and the numbers `npm run eval:answers` prints. Synthetic data only.
import { mkdtempSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";

import { answersFileName, buildAnswersFile, claimsFromDom, classifyText, failureCodeOf, type QuestionRecord } from "../../e2e/answers-live/record";
import { newestAnswersFile, runEvalAnswers, summarize, toPayloads } from "../../scripts/eval-answers";

describe("classifyText: the screen's fixed messages", () => {
  it("maps each held-back message to its check", () => {
    expect(classifyText("Answer held back: citation check")).toEqual({ status: "held_back", check: "citation" });
    expect(classifyText("Answer held back: relevance check")).toEqual({ status: "held_back", check: "relevance" });
    expect(classifyText("Answer held back: grounding check")).toEqual({ status: "held_back", check: "grounding" });
    expect(classifyText("Answer held back: number check")).toEqual({ status: "held_back", check: "number" });
    expect(classifyText("Answer held back: safety check")).toEqual({ status: "held_back", check: "output" });
  });
  it("maps the other messages", () => {
    expect(classifyText("Not enough evidence in these abstracts to answer.")).toEqual({ status: "not_enough_evidence" });
    expect(classifyText("No answer this time.")).toEqual({ status: "no_answer" });
  });
  it("returns null for progress text and anything else", () => {
    expect(classifyText("Downloading the model: 40%")).toBeNull();
    expect(classifyText("Writing the answer… 100% downloaded")).toBeNull();
    expect(classifyText("")).toBeNull();
  });
});

describe("failureCodeOf: a stuck or lost question gets a fixed word, never the message", () => {
  const named = (name: string, message = "x") => Object.assign(new Error(message), { name });
  it("maps deadlines and Playwright timeouts to timeout", () => {
    expect(failureCodeOf(named("TimeoutError"))).toBe("timeout");
  });
  it("maps a closed or crashed page to page_lost", () => {
    expect(failureCodeOf(new Error("Target page, context or browser has been closed"))).toBe("page_lost");
    expect(failureCodeOf(new Error("Page crashed"))).toBe("page_lost");
  });
  it("maps anything else to no_outcome", () => {
    expect(failureCodeOf(new Error("boom"))).toBe("no_outcome");
    expect(failureCodeOf("text")).toBe("no_outcome");
  });
});

describe("claimsFromDom", () => {
  // SPEC-023 D10 (AC8): a shown quote is abstract text, so only the sentence ids from the #s- links are kept.
  it("keeps only the sentence ids from the #s- links, never the quoted text", () => {
    const claims = claimsFromDom([
      { text: "  AUC was higher.  ", hrefs: ["#s-90000001:2", "#s-90000002:1"] },
      { text: "No links here.", hrefs: [] },
      { text: "Other href.", hrefs: ["https://example.org/x", "#s-90000003:4"] },
    ]);
    expect(claims).toEqual([
      { sentenceIds: ["90000001:2", "90000002:1"] },
      { sentenceIds: [] },
      { sentenceIds: ["90000003:4"] },
    ]);
    expect(JSON.stringify(claims)).not.toContain("AUC");
  });
});

const records: QuestionRecord[] = [
  { questionId: "Q01", question: "Synthetic one?", pmids: ["90000001"], status: "answered", claims: [{ sentenceIds: ["90000001:1"] }] },
  { questionId: "Q02", question: "Synthetic two?", pmids: ["90000002"], status: "not_enough_evidence" },
  { questionId: "Q03", question: "Synthetic three?", pmids: [], status: "held_back", check: "number" },
  { questionId: "Q04", question: "Synthetic four?", pmids: ["90000004"], status: "failed", code: "timeout" },
  { questionId: "Q05", question: "Synthetic five?", pmids: ["90000005"], status: "no_answer" },
];

describe("results file", () => {
  it("is named answers-<UTC stamp>.json in the style of the other result files", () => {
    expect(answersFileName("2026-12-09T14:05:06.789Z")).toBe("answers-2026-12-09T14-05-06Z.json");
  });
  it("holds only ids, questions, statuses and claims", () => {
    const f = buildAnswersFile("2026-12-09T14:05:06.789Z", "Llama-synthetic", records);
    expect(f).toEqual({ startedAt: "2026-12-09T14:05:06.789Z", modelId: "Llama-synthetic", questions: records });
  });
});

describe("summarize and toPayloads", () => {
  it("counts answers out of the questions, and per status", () => {
    const s = summarize(records);
    expect(s.total).toBe(5);
    expect(s.answered).toBe(1);
    expect(s.everyAnswerCitesOwnResults).toBe(true);
    expect(s.byStatus).toEqual({ answered: 1, not_enough_evidence: 1, "held_back:number": 1, "failed:timeout": 1, no_answer: 1 });
  });
  it("flags an answer with a claim that cites nothing", () => {
    const bad: QuestionRecord[] = [{ questionId: "Q01", question: "q", pmids: [], status: "answered", claims: [{ sentenceIds: [] }] }];
    expect(summarize(bad).everyAnswerCitesOwnResults).toBe(false);
    const empty: QuestionRecord[] = [{ questionId: "Q01", question: "q", pmids: [], status: "answered", claims: [] }];
    expect(summarize(empty).everyAnswerCitesOwnResults).toBe(false);
  });
  it("flags a claim that cites a PMID outside the record, or a malformed id", () => {
    const mk = (ids: string[]): QuestionRecord[] => [{ questionId: "Q01", question: "q", pmids: ["90000001"], status: "answered", claims: [{ sentenceIds: ids }] }];
    expect(summarize(mk(["90000001:3"])).everyAnswerCitesOwnResults).toBe(true);
    expect(summarize(mk(["90000001:3", "90000009:1"])).everyAnswerCitesOwnResults).toBe(false);
    expect(summarize(mk(["90000001-3"])).everyAnswerCitesOwnResults).toBe(false);
    expect(summarize(mk(["90000001:0"])).everyAnswerCitesOwnResults).toBe(false);
    expect(summarize(mk(["abc:1"])).everyAnswerCitesOwnResults).toBe(false);
  });
  it("prints NO when the check fails", async () => {
    const bad = buildAnswersFile("2026-12-09T14:05:06.789Z", "m", [{ questionId: "Q01", question: "q", pmids: ["90000001"], status: "answered", claims: [{ sentenceIds: ["90000009:1"] }] }]);
    const dir = tmpResults(["answers-2026-12-09T10-00-00Z.json"], bad);
    const lines: string[] = [];
    await runEvalAnswers({ resultsDir: dir, env: {}, print: (l) => lines.push(l) });
    expect(lines.join("\n")).toContain("from its own results: NO");
  });
  it("builds payloads with ids only", () => {
    const [first, , third, fourth] = toPayloads(records);
    expect(first!.claims).toEqual([{ sentenceIds: ["90000001:1"] }]);
    expect(first!.scores).toEqual({ citesOwnResults: true, answered: true });
    expect(third!.status).toBe("held_back:number");
    expect(fourth!.status).toBe("failed:timeout");
    expect(fourth!.scores.answered).toBe(false);
  });
});

function tmpResults(names: string[], body: unknown): string {
  const dir = mkdtempSync(path.join(os.tmpdir(), "answers-"));
  for (const n of names) writeFileSync(path.join(dir, n), JSON.stringify(body));
  return dir;
}

describe("runEvalAnswers", () => {
  const file = buildAnswersFile("2026-12-09T14:05:06.789Z", "m", records);

  it("picks the newest answers file and ignores the other result files", () => {
    const dir = tmpResults(["answers-2026-12-08T10-00-00Z.json", "answers-2026-12-09T10-00-00Z.json", "model-trial-2026-12-10T10-00-00Z.json"], file);
    expect(path.basename(newestAnswersFile(dir)!)).toBe("answers-2026-12-09T10-00-00Z.json");
    expect(newestAnswersFile(tmpResults(["model-trial-x.json"], file))).toBeNull();
  });

  it("with no key: prints the numbers, returns skipped_no_key and makes no network call", async () => {
    const dir = tmpResults(["answers-2026-12-09T10-00-00Z.json"], file);
    const lines: string[] = [];
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    const result = await runEvalAnswers({ resultsDir: dir, env: {}, print: (l) => lines.push(l) });
    expect(result).toBe("skipped_no_key");
    expect(fetchSpy).not.toHaveBeenCalled();
    fetchSpy.mockRestore();
    const out = lines.join("\n");
    expect(out).toContain("1 of 5 questions got an answer");
    expect(out).toContain("Every answer shown cites sentences from its own results: yes (citation, relevance and safety checks ran in the browser and are not re-run here)");
    expect(out).toContain("held_back:number: 1");
    expect(out).toMatch(/skipped/i);
  });

  it("with a key: uploads through the injected client", async () => {
    const dir = tmpResults(["answers-2026-12-09T10-00-00Z.json"], file);
    const upload = vi.fn(async () => "uploaded" as const);
    const result = await runEvalAnswers({ resultsDir: dir, env: { LANGSMITH_API_KEY: "k" }, print: () => {}, upload });
    expect(result).toBe("uploaded");
    expect(upload).toHaveBeenCalledTimes(1);
  });

  it("says so when there is no results file", async () => {
    const lines: string[] = [];
    await expect(runEvalAnswers({ resultsDir: tmpResults([], {}), env: {}, print: (l) => lines.push(l) })).rejects.toThrow(/No answers file/);
  });
});
