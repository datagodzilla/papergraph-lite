import { describe, expect, it } from "vitest";

import trial from "../fixtures/answer_trial.json";
import { scoreReply } from "../../e2e/model-trial/score";
import { buildMessages, parseDraft } from "../../lib/answer/prompt";
import { checkAnswer } from "../../lib/answer/checks";
import { createFakeModel } from "../../lib/answer/model";
import type { EvidenceSentence } from "../../lib/evidence/sentences";

// The model trial's inputs (T-020). Every question and sentence is invented; PMIDs start with 9.
interface TrialQuestion {
  question: string;
  expect: "answered" | "not_enough_evidence";
  sentences: EvidenceSentence[];
}
const questions = trial.questions as TrialQuestion[];

describe("answer_trial.json", () => {
  it("has 5 to 8 questions with 4 to 8 sentences each", () => {
    expect(questions.length).toBeGreaterThanOrEqual(5);
    expect(questions.length).toBeLessThanOrEqual(8);
    for (const q of questions) {
      expect(q.sentences.length).toBeGreaterThanOrEqual(4);
      expect(q.sentences.length).toBeLessThanOrEqual(8);
    }
  });

  it("uses unique pmid:n IDs whose pmid matches, with made-up 9xxxxxxx PMIDs", () => {
    const ids = questions.flatMap((q) => q.sentences.map((s) => s.id));
    expect(new Set(ids).size).toBe(ids.length);
    for (const q of questions) {
      for (const s of q.sentences) {
        expect(s.id).toMatch(/^9\d{7}:[1-9]\d*$/);
        expect(s.id.split(":")[0]).toBe(s.pmid);
        expect(s.text.length).toBeGreaterThan(20);
      }
    }
  });

  it("has exactly one question the sentences cannot answer", () => {
    expect(questions.filter((q) => q.expect === "not_enough_evidence")).toHaveLength(1);
  });

  it("exercises the number check: a negative value, a range and a percentage appear", () => {
    const all = questions.flatMap((q) => q.sentences.map((s) => s.text)).join("\n");
    expect(all).toMatch(/-\d/);
    expect(all).toMatch(/\d-\d|\d to \d/);
    expect(all).toMatch(/\d%/);
  });
});

describe("a fake-model pass over the trial", () => {
  it("runs buildMessages -> generate -> parseDraft -> checkAnswer for every question", async () => {
    // The fake cites the first sentence of each answerable question, restating it word for word.
    const replies = questions.map((q) =>
      q.expect === "not_enough_evidence"
        ? JSON.stringify({ status: "not_enough_evidence", claims: [] })
        : JSON.stringify({
            status: "answered",
            claims: [{ text: q.sentences[0].text, sentence_ids: [q.sentences[0].id] }],
          }),
    );
    const model = createFakeModel(replies);
    await model.load(() => {});
    for (const q of questions) {
      const messages = buildMessages(q.question, q.sentences);
      expect(messages).toHaveLength(2);
      const reply = await model.generate(messages, { maxTokens: 100 });
      const draft = parseDraft(reply);
      expect(draft).not.toBeNull();
      const scored = scoreReply(q.question, q.expect, reply, q.sentences);
      expect(scored.readable).toBe(true);
      expect(scored.passed).toBe(true);
      if (q.expect === "answered") expect(checkAnswer(q.question, draft!, q.sentences).ok).toBe(true);
    }
  });
});

describe("scoreReply", () => {
  const q = questions.find((x) => x.expect === "answered")!;
  it("marks prose as unreadable and failing", () => {
    expect(scoreReply(q.question, q.expect, "I think so.", q.sentences)).toEqual({
      readable: false,
      passed: false,
      failed: "unreadable",
    });
  });
  it("names the failed check for a claim citing an unknown sentence", () => {
    const reply = JSON.stringify({ status: "answered", claims: [{ text: "x", sentence_ids: ["99999999:1"] }] });
    expect(scoreReply(q.question, q.expect, reply, q.sentences)).toEqual({
      readable: true,
      passed: false,
      failed: "citation",
    });
  });
  it("passes an unanswerable question only when the model declines", () => {
    const claims = [{ text: "x", sentence_ids: [q.sentences[0].id] }];
    const answered = JSON.stringify({ status: "answered", claims });
    expect(scoreReply(q.question, "not_enough_evidence", answered, q.sentences).passed).toBe(false);
    const declined = JSON.stringify({ status: "not_enough_evidence", claims: [] });
    expect(scoreReply(q.question, "not_enough_evidence", declined, q.sentences).passed).toBe(true);
  });
});
