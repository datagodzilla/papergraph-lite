import { describe, expect, it } from "vitest";

import trial from "../fixtures/answer_trial.json";
import { scoreReply } from "../../e2e/model-trial/score";
import { buildMessages, parseDraft } from "../../lib/answer/prompt";
import { checkPicks } from "../../lib/answer/checks";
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
  // SPEC-023: the model picks sentence IDs, and the picks are checked one by one. The fake picks every sentence.
  // Known limit (ISSUE-019 row 31): the trial has no paper titles, so a right answer worded unlike its question fails
  // relevance. "The area under the curve was 0.74" shares no word with "How accurate was the model at predicting
  // 30-day readmission?". On the site, the paper's title usually carries the topic.
  const WORDED_DIFFERENTLY = "How accurate was the model at predicting 30-day readmission?";

  it("runs buildMessages -> generate -> parseDraft -> checkPicks for every question", async () => {
    const replies = questions.map((q) =>
      q.expect === "not_enough_evidence"
        ? JSON.stringify({ status: "not_enough_evidence", sentence_ids: [] })
        : JSON.stringify({ status: "answered", sentence_ids: q.sentences.map((s) => s.id) }),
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
      if (q.question === WORDED_DIFFERENTLY) {
        expect(scored).toMatchObject({ passed: false, failed: "relevance" });
        continue;
      }
      expect(scored.passed, q.question).toBe(true);
      if (q.expect === "answered") expect(checkPicks(q.question, draft!.sentenceIds, q.sentences, new Map()).failed).toBeNull();
    }
  });

  it("the known limit: the same right answer passes once its paper's title names the topic", () => {
    const q = questions.find((x) => x.question === WORDED_DIFFERENTLY)!;
    const auc = q.sentences.find((s) => s.text.startsWith("The area under the curve was 0.74"))!;
    const titles = new Map([[auc.pmid, "Predicting 30-day readmission with gradient boosting"]]);
    expect(checkPicks(q.question, [auc.id], q.sentences, titles).kept).toEqual([auc]);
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
  it("names the failed check for a pick of an unknown sentence", () => {
    const reply = JSON.stringify({ status: "answered", sentence_ids: ["99999999:1"] });
    expect(scoreReply(q.question, q.expect, reply, q.sentences)).toEqual({
      readable: true,
      passed: false,
      failed: "citation",
    });
  });
  it("passes an unanswerable question only when the model declines", () => {
    const answered = JSON.stringify({ status: "answered", sentence_ids: [q.sentences[0].id] });
    expect(scoreReply(q.question, "not_enough_evidence", answered, q.sentences).passed).toBe(false);
    const declined = JSON.stringify({ status: "not_enough_evidence", sentence_ids: [] });
    expect(scoreReply(q.question, "not_enough_evidence", declined, q.sentences).passed).toBe(true);
  });
});
