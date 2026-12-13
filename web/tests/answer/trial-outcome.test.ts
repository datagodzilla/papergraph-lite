import { describe, expect, it, vi } from "vitest";

import trial from "../fixtures/answer_trial.json";
import { instrumentModel, makeProgressReporter, scoreOutcome, stageLine, toArticleViews } from "../../e2e/model-trial/answer-trial";
import { createFakeModel } from "../../lib/answer/model";
import { selectEvidence } from "../../lib/answer/select";
import { runAnswer, type AnswerOutcome, type NodeTiming } from "../../lib/graph";
import type { EvidenceSentence } from "../../lib/evidence/sentences";

interface Q {
  question: string;
  expect: "answered" | "not_enough_evidence";
  sentences: EvidenceSentence[];
}
const questions = trial.questions as Q[];
const gen = (n: number): NodeTiming[] => Array.from({ length: n }, () => ({ name: "generate" as const, ms: 1 }));

describe("toArticleViews", () => {
  it("makes one view per pmid, ranked by first appearance, never retracted, with only fixture sentences", () => {
    const q = questions[0];
    const views = toArticleViews(q.sentences);
    expect(views.map((v) => v.record.pmid)).toEqual(["91000001", "91000002"]);
    expect(views.map((v) => v.rank)).toEqual([1, 2]);
    expect(views.every((v) => v.record.retracted === false)).toBe(true);
    expect(views.flatMap((v) => v.sentences)).toEqual(q.sentences);
    for (const v of views) {
      expect(v.top.length).toBeGreaterThan(0);
      for (const s of v.top) expect(v.sentences).toContain(s);
    }
  });
  it("gives selectEvidence something to read for every question", () => {
    for (const q of questions) {
      const picked = selectEvidence(toArticleViews(q.sentences));
      expect(picked.length, q.question).toBeGreaterThan(0);
    }
  });
});

describe("scoreOutcome", () => {
  const claims = [{ text: "x", citations: [] }];
  it("passes an answered outcome on an answerable question and counts generate attempts", () => {
    const o: AnswerOutcome = { status: "answered", claims, findings: { quotes: [], groups: [] }, droppedClaims: 0, timings: [...gen(2), { name: "verify", ms: 1 }] };
    expect(scoreOutcome("answered", o, true)).toEqual({ readable: true, passed: true, failed: null, attempts: 2 });
  });
  it("gives fixed codes for every other outcome on an answerable question", () => {
    expect(scoreOutcome("answered", { status: "not_enough_evidence", timings: gen(1) }, true)).toMatchObject({ passed: false, failed: "declined" });
    expect(scoreOutcome("answered", { status: "held_back", check: "relevance", timings: gen(2) }, true)).toMatchObject({ passed: false, failed: "held_back:relevance", attempts: 2 });
    expect(scoreOutcome("answered", { status: "model_error", code: "out_of_memory", timings: gen(1) }, false)).toMatchObject({ passed: false, failed: "model_error:out_of_memory" });
    expect(scoreOutcome("answered", { status: "model_error", code: "unreadable", timings: gen(2) }, false)).toMatchObject({ failed: "model_error:unreadable" });
  });
  it("passes a decline on the unanswerable question, and fails an answer", () => {
    expect(scoreOutcome("not_enough_evidence", { status: "not_enough_evidence", timings: gen(1) }, true)).toMatchObject({ passed: true, failed: null });
    expect(scoreOutcome("not_enough_evidence", { status: "answered", claims, findings: { quotes: [], groups: [] }, droppedClaims: 0, timings: gen(1) }, true)).toMatchObject({ passed: false, failed: "answered_anyway" });
    expect(scoreOutcome("not_enough_evidence", { status: "held_back", check: "output", timings: gen(2) }, true)).toMatchObject({ passed: false, failed: "held_back:output" });
  });
  it("gives model_error:<code> on the unanswerable question too", () => {
    expect(scoreOutcome("not_enough_evidence", { status: "model_error", code: "timeout", timings: gen(1) }, false)).toEqual({
      readable: false,
      passed: false,
      failed: "model_error:timeout",
      attempts: 1,
    });
  });
  it("falls back to 'unexpected' for a status it does not know", () => {
    const odd = { status: "something_new", timings: gen(1) } as unknown as AnswerOutcome;
    expect(scoreOutcome("answered", odd, true)).toMatchObject({ passed: false, failed: "unexpected" });
  });
  it("counts zero attempts when the model was never called", () => {
    expect(scoreOutcome("not_enough_evidence", { status: "not_enough_evidence", timings: [] }, false).attempts).toBe(0);
  });
  it("readable means some attempt produced a parseable draft, whatever the outcome", () => {
    // Failed a check on attempt 1, then timed out: a draft was read, so readable.
    expect(scoreOutcome("answered", { status: "model_error", code: "timeout", timings: gen(2) }, true).readable).toBe(true);
    // Memory ran out before any draft: not readable.
    expect(scoreOutcome("answered", { status: "model_error", code: "out_of_memory", timings: gen(1) }, false).readable).toBe(false);
    // Every attempt unreadable.
    expect(scoreOutcome("answered", { status: "model_error", code: "unreadable", timings: gen(2) }, false).readable).toBe(false);
  });
});

describe("instrumentModel", () => {
  it("passes replies through, totals characters and time, and logs each reply only when asked", async () => {
    const log = vi.fn();
    const { model, stats } = instrumentModel(createFakeModel(["abcd", "ef"]), log);
    await model.load(() => {});
    expect(await model.generate([], { maxTokens: 5 })).toBe("abcd");
    expect(await model.generate([], { maxTokens: 5 })).toBe("ef");
    expect(stats.chars).toBe(6);
    expect(stats.genMs).toBeGreaterThanOrEqual(0);
    const lines = log.mock.calls.map((c) => c[0] as string);
    expect(lines.filter((l) => l.startsWith("reply:"))).toHaveLength(2);
    expect(lines.find((l) => l.startsWith("reply:"))).toContain("abcd");
    // each attempt logs its start and its end around the reply
    expect(lines.filter((l) => l.startsWith("attempt 1 "))).toHaveLength(2);
    expect(lines.filter((l) => l.startsWith("attempt 2 "))).toHaveLength(2);

    const quiet = instrumentModel(createFakeModel(["zz"]));
    expect(await quiet.model.generate([], { maxTokens: 5 })).toBe("zz");
    expect(quiet.stats.chars).toBe(2);
  });
  it("counts the replies that parse as a draft, and no others", async () => {
    const good = JSON.stringify({ status: "not_enough_evidence", sentence_ids: [] });
    const { model, stats } = instrumentModel(createFakeModel(["not json", good, "{}"]));
    for (let i = 0; i < 3; i++) await model.generate([], { maxTokens: 5 });
    expect(stats.drafts).toBe(1);
  });
  it("runs inside runAnswer end to end", async () => {
    const q = questions[0];
    // SPEC-024 D4 changed this input: the fixture's first sentence is BACKGROUND and is no longer offered, so the
    // fake model picks the first sentence the app does offer.
    const articles = toArticleViews(q.sentences);
    const reply = JSON.stringify({ status: "answered", sentence_ids: [selectEvidence(articles, q.question)[0].id] });
    const { model } = instrumentModel(createFakeModel([reply]));
    const out = await runAnswer({ question: q.question, articles }, { model });
    expect(out.status).toBe("answered");
    expect(scoreOutcome("answered", out, true).attempts).toBe(1);
  });
});

describe("stageLine", () => {
  it("formats fixed stage lines with no reply text", () => {
    expect(stageLine({ kind: "load_start" })).toBe("load start");
    expect(stageLine({ kind: "load_done", seconds: 31.456 })).toBe("load done 31.5s");
    expect(stageLine({ kind: "question_start", n: 2 })).toBe("q2 start");
    expect(stageLine({ kind: "question_done", n: 2, code: "held_back:number", attempts: 2, seconds: 12.04 })).toBe(
      "q2 done held_back:number attempts=2 12.0s",
    );
    expect(stageLine({ kind: "question_done", n: 3, code: "passed", attempts: 1, seconds: 4 })).toBe("q3 done passed attempts=1 4.0s");
    expect(stageLine({ kind: "attempt_start", n: 1 })).toBe("attempt 1 start");
    expect(stageLine({ kind: "attempt_end", n: 1, seconds: 7.25 })).toBe("attempt 1 end 7.3s");
  });
});

describe("makeProgressReporter", () => {
  it("logs the first report whatever its value, then once per 10-point step", () => {
    const log = vi.fn();
    const report = makeProgressReporter(log);
    report(0.04); // first: always logged
    report(0.05);
    report(0.09);
    report(0.1);
    report(0.19);
    report(0.25);
    report(0.255);
    report(1);
    report(1);
    expect(log.mock.calls.map((c) => c[0])).toEqual(["load 4%", "load 10%", "load 20%", "load 100%"]);
  });
  it("jumps over skipped steps with one line, clamps, and ignores values that are not numbers", () => {
    const log = vi.fn();
    const report = makeProgressReporter(log);
    report(0.5);
    report(Number.NaN);
    report(-3);
    report(7);
    expect(log.mock.calls.map((c) => c[0])).toEqual(["load 50%", "load 100%"]);
  });
});
