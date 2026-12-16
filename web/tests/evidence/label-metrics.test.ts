// SPEC-031 D3, D9, AC2, AC3: label one paper's candidates with the model, then check every label in code.
import { describe, expect, it } from "vitest";
import { createFakeModel, type AnswerModel } from "@/lib/answer/model";
import { serializeGenerate } from "@/lib/answer/shared-model";
import { listCandidates } from "@/lib/evidence/candidates";
import { labelMetrics } from "@/lib/evidence/label-metrics";
import type { EvidenceSentence } from "@/lib/evidence/sentences";

const sent = (text: string, id: string): EvidenceSentence => ({ id, pmid: id.split(":")[0], section: null, text });
const reply = (labels: object[]) => JSON.stringify({ labels });
const OPTS = { timeoutS: 5 };

describe("labelMetrics", () => {
  it("keeps a labelled ratio with the candidate's value and interval, never a value from the reply", async () => {
    const s = [sent("The hazard ratio was 0.79 (95% CI 0.72-0.87) for death.", "11111111:1")];
    const [c] = s.flatMap(listCandidates);
    const model = createFakeModel([reply([{ id: "c1", kind: "hr", value: 9 }])]);
    const out = await labelMetrics(s, model, OPTS);
    expect(out.status).toBe("labelled");
    expect(out.metrics).toHaveLength(1);
    expect(out.metrics[0]).toMatchObject({ kind: "hr", value: c.value, interval: c.interval, raw: c.raw, sentenceId: c.sentenceId, unit: null });
    expect(out.metrics[0].value).not.toBe(9);
    expect(out.dropped).toEqual([]);
  });

  it("drops an unknown ID and keeps the rest", async () => {
    const s = [sent("The C-statistic was 0.85 in the validation set.", "11111111:1")];
    const [c] = s.flatMap(listCandidates);
    const model = createFakeModel([reply([{ id: "c99", kind: "auc" }, { id: "c1", kind: "auc" }])]);
    const out = await labelMetrics(s, model, OPTS);
    expect(out.metrics.map((m) => m.raw)).toEqual([c.raw]);
    expect(out.dropped).toEqual([{ id: "c99", reason: "unknown_id" }]);
  });

  // SPEC-031 prompt change 1 (2026-12-15): the model sees short IDs c1, c2, ... in text order, never the long ones.
  it("maps short prompt IDs back to candidates in text order, and a long candidate ID in the reply is unknown", async () => {
    const s = [
      sent("The odds ratio was 1.4 overall.", "11111111:1"),
      sent("The C-statistic was 0.85 and 0.81 in the two sets.", "11111111:2"),
    ];
    const cands = s.flatMap(listCandidates);
    expect(cands).toHaveLength(3);
    const model = createFakeModel([reply([{ id: "c3", kind: "auc" }, { id: "c1", kind: "or" }, { id: cands[1].id, kind: "auc" }])]);
    const out = await labelMetrics(s, model, OPTS);
    expect(out.metrics.map((m) => [m.kind, m.raw])).toEqual([
      ["or", cands[0].raw],
      ["auc", cands[2].raw],
    ]);
    expect(out.dropped).toEqual([{ id: cands[1].id, reason: "unknown_id" }]);
  });

  it("drops both labels when one candidate is labelled twice with different kinds", async () => {
    const s = [sent("The AUC was 0.85 here.", "11111111:1")];
    const [c] = s.flatMap(listCandidates);
    const model = createFakeModel([reply([{ id: "c1", kind: "auc" }, { id: "c1", kind: "or" }])]);
    const out = await labelMetrics(s, model, OPTS);
    expect(out.metrics).toEqual([]);
    expect(out.dropped).toEqual([
      { id: c.id, reason: "contradicted" },
      { id: c.id, reason: "contradicted" },
    ]);
  });

  it("drops an AUC above 1 as auc_range", async () => {
    const s = [sent("The AUC was 1.2 in this set.", "11111111:1")];
    const [c] = s.flatMap(listCandidates);
    const out = await labelMetrics(s, createFakeModel([reply([{ id: "c1", kind: "auc" }])]), OPTS);
    expect(out.metrics).toEqual([]);
    expect(out.dropped).toEqual([{ id: c.id, reason: "auc_range" }]);
  });

  it("drops a hazard ratio of zero as ratio_range", async () => {
    // listCandidates keeps an interval only when it holds the value, so a ratio can only fail on its own value.
    const s = [sent("The hazard ratio was 0.0 (95% CI 0.0-0.9) for death.", "11111111:1")];
    const [c] = s.flatMap(listCandidates);
    expect(c.value).toBe(0);
    const out = await labelMetrics(s, createFakeModel([reply([{ id: "c1", kind: "hr" }])]), OPTS);
    expect(out.metrics).toEqual([]);
    expect(out.dropped).toEqual([{ id: c.id, reason: "ratio_range" }]);
  });

  it("drops an n written with a decimal point as n_not_whole", async () => {
    const s = [sent("We enrolled 12.5 patients in total.", "11111111:1")];
    const [c] = s.flatMap(listCandidates);
    const out = await labelMetrics(s, createFakeModel([reply([{ id: "c1", kind: "n" }])]), OPTS);
    expect(out.metrics).toEqual([]);
    expect(out.dropped).toEqual([{ id: c.id, reason: "n_not_whole" }]);
  });

  it("drops a ratio of zero as ratio_range, an n with an interval or below 1 as n_not_whole (candidates carry no sign, so an AUC below 0 cannot arise)", async () => {
    const s = [
      sent("The odds ratio was 0.0 here.", "11111111:1"),
      sent("The cohort held 0 adults.", "11111111:2"),
    ];
    const cands = s.flatMap(listCandidates);
    const [r, n] = cands;
    const labels = [{ id: "c1", kind: "or" }, { id: "c2", kind: "n" }];
    const out = await labelMetrics(s, createFakeModel([reply(labels)]), OPTS);
    expect(out.dropped[0]).toEqual({ id: r.id, reason: "ratio_range" });
    expect(out.dropped[1]).toEqual({ id: n.id, reason: "n_not_whole" });
    expect(out.metrics).toEqual([]);
  });

  it("drops an n written 12.0 as n_not_whole even though its value is whole", async () => {
    const s = [sent("We enrolled 12.0 patients in total.", "11111111:1")];
    const [c] = s.flatMap(listCandidates);
    expect(c.value).toBe(12);
    expect(c.hasDecimal).toBe(true);
    const out = await labelMetrics(s, createFakeModel([reply([{ id: "c1", kind: "n" }])]), OPTS);
    expect(out.metrics).toEqual([]);
    expect(out.dropped).toEqual([{ id: c.id, reason: "n_not_whole" }]);
  });

  it("drops an n that carries an interval as n_not_whole", async () => {
    // Whole number, no decimal point of its own, but a readable interval (interval bounds need a decimal point).
    const s = [sent("We studied 100 (95% CI 99.5-100.5) adults.", "11111111:1")];
    const [c] = s.flatMap(listCandidates);
    expect(c.value).toBe(100);
    expect(c.hasDecimal).toBe(false);
    expect(c.interval).toEqual([99.5, 100.5]);
    const out = await labelMetrics(s, createFakeModel([reply([{ id: "c1", kind: "n" }])]), OPTS);
    expect(out.metrics).toEqual([]);
    expect(out.dropped).toEqual([{ id: c.id, reason: "n_not_whole" }]);
  });

  it("drops a follow_up on a number with no duration word as follow_up_no_unit", async () => {
    const s = [sent("Follow-up was 5 in the cohort.", "11111111:1")];
    const [c] = s.flatMap(listCandidates);
    expect(c.duration).toBeNull();
    const out = await labelMetrics(s, createFakeModel([reply([{ id: "c1", kind: "follow_up" }])]), OPTS);
    expect(out.metrics).toEqual([]);
    expect(out.dropped).toEqual([{ id: c.id, reason: "follow_up_no_unit" }]);
  });

  it("keeps a follow_up with its duration as the unit", async () => {
    const s = [sent("Median follow-up was 5 years.", "11111111:1")];
    expect(s.flatMap(listCandidates)).toHaveLength(1); // so the reply's c1 is this candidate
    const out = await labelMetrics(s, createFakeModel([reply([{ id: "c1", kind: "follow_up" }])]), OPTS);
    expect(out.metrics).toHaveLength(1);
    expect(out.metrics[0]).toMatchObject({ kind: "follow_up", value: 5, unit: "years" });
  });

  it("keeps a value labelled twice for one paper once, the first in text order", async () => {
    const s = [
      sent("A total of 4,512 adults were studied.", "11111111:1"),
      sent("The validation set held 4,512 adults.", "11111111:2"),
    ];
    const cands = s.flatMap(listCandidates);
    expect(cands).toHaveLength(2);
    // reply lists the later one first; text order still decides
    const model = createFakeModel([reply([{ id: "c2", kind: "n" }, { id: "c1", kind: "n" }])]);
    const out = await labelMetrics(s, model, OPTS);
    expect(out.metrics).toHaveLength(1);
    expect(out.metrics[0].sentenceId).toBe("11111111:1");
    expect(out.metrics[0].raw).toBe(cands[0].raw);
  });

  it("makes no model call when there are no candidates", async () => {
    const out = await labelMetrics([sent("Nothing numeric here.", "11111111:1")], createFakeModel([]), OPTS);
    expect(out.status).toBe("no_candidates");
    expect(out.metrics).toEqual([]);
    expect(out.dropped).toEqual([]);
  });

  it("returns status unreadable for a reply parseLabels rejects, with no metrics", async () => {
    const s = [sent("The AUC was 0.85 here.", "11111111:1")];
    const out = await labelMetrics(s, createFakeModel(["not json at all"]), OPTS);
    expect(out.status).toBe("unreadable");
    expect(out.metrics).toEqual([]);
  });

  it("returns status timeout when the call outlasts timeoutS", async () => {
    const s = [sent("The AUC was 0.85 here.", "11111111:1")];
    const out = await labelMetrics(s, createFakeModel([], { hang: true }), { timeoutS: 0.05 });
    expect(out.status).toBe("timeout");
    expect(out.metrics).toEqual([]);
  });

  it("returns status error, not timeout, when the caller's signal aborts", async () => {
    const s = [sent("The AUC was 0.85 here.", "11111111:1")];
    const ctl = new AbortController();
    const p = labelMetrics(s, createFakeModel([], { hang: true }), { timeoutS: 5, signal: ctl.signal });
    ctl.abort();
    const out = await p;
    expect(out.status).toBe("error");
    expect(out.metrics).toEqual([]);
  });

  it("returns status error when generate rejects", async () => {
    const s = [sent("The AUC was 0.85 here.", "11111111:1")];
    const out = await labelMetrics(s, createFakeModel([], { generateError: new Error("boom") }), OPTS);
    expect(out.status).toBe("error");
    expect(out.metrics).toEqual([]);
  });

  it("measures ms with the injected clock", async () => {
    const s = [sent("The AUC was 0.85 here.", "11111111:1")];
    expect(s.flatMap(listCandidates)).toHaveLength(1); // so the reply's c1 is this candidate
    let t = 100;
    const out = await labelMetrics(s, createFakeModel([reply([{ id: "c1", kind: "auc" }])]), { timeoutS: 5, now: () => (t += 40) });
    expect(out.ms).toBe(40);
  });
});

// SPEC-031 D9 (Task 5, T5-R8): the budget counts from the moment the call starts on the engine, not from the queue.
describe("labelMetrics behind a slow call", () => {
  it("a label queued behind a slow call is not timed out by its wait, and ms covers only its own run", async () => {
    const s = [sent("The AUC was 0.85 in the validation set.", "11111111:1")];
    expect(s.flatMap(listCandidates)).toHaveLength(1); // so the reply's c1 is this candidate
    let calls = 0;
    const inner: AnswerModel = {
      async load() {},
      async generate(_m, opts) {
        opts.onStart?.();
        calls += 1;
        const mine = calls;
        await new Promise((r) => setTimeout(r, mine === 1 ? 300 : 20));
        return mine === 1 ? "slow" : reply([{ id: "c1", kind: "auc" }]);
      },
    };
    const queued = serializeGenerate(inner);
    const first = queued.generate([], { maxTokens: 5 }); // the slow call holds the engine
    const out = await labelMetrics(s, queued, { timeoutS: 0.1 });
    await first;
    expect(out.status).toBe("labelled");
    expect(out.metrics).toHaveLength(1);
    expect(out.ms).toBeLessThan(100); // its own 20 ms run, not the 300 ms wait
  });
});
