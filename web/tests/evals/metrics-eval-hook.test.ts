// SPEC-031 D7 (M5 Task 6): the eval-only browser hook that labels the abstracts of given PMIDs. Synthetic data only.
import { createHash } from "node:crypto";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  METRICS_EVAL_HOOK,
  METRICS_EVAL_TIMEOUT_CEILING_S,
  evalTimeoutS,
  registerMetricsEvalHook,
  runMetricsEval,
} from "@/components/results/metrics-eval-hook";
import { ModelError, createFakeModel } from "@/lib/answer/model";
import { metricsEvalHookEnabled } from "@/lib/config";
import { LABEL_SCHEMA, LABEL_SYSTEM_PROMPT } from "@/lib/evidence/label-prompt";
import type { LabelOutcome } from "@/lib/evidence/label-metrics";
import type { PubmedRecord } from "@/lib/types";

afterEach(() => vi.unstubAllEnvs());

const rec = (pmid: string, text: string): PubmedRecord => ({
  pmid,
  title: `Invented title ${pmid}`,
  abstract: [{ label: null, text }],
  mesh: [],
  keywords: [],
  articleTypes: [],
  journal: "Journal of Invented Things",
  year: 2020,
  retracted: false,
  titleSource: "article",
});
const client = (records: PubmedRecord[]) => ({ fetchRecords: async (ids: string[]) => records.filter((r) => ids.includes(r.pmid)) });
const outcome = (over: Partial<LabelOutcome>): LabelOutcome => ({ metrics: [], dropped: [], status: "labelled", ms: 10, ...over });

describe("the hook switch", () => {
  it("the hook exists only when metricsEvalHookEnabled() is true", () => {
    expect(metricsEvalHookEnabled()).toBe(false);
    const w: Record<string, unknown> = {};
    expect(registerMetricsEvalHook(w)).toBeNull();
    expect(w[METRICS_EVAL_HOOK]).toBeUndefined();

    vi.stubEnv("NEXT_PUBLIC_TEST_METRICS_EVAL", "1");
    expect(metricsEvalHookEnabled()).toBe(true);
    const cleanup = registerMetricsEvalHook(w);
    expect(typeof (w[METRICS_EVAL_HOOK] as { run: unknown }).run).toBe("function");
    cleanup?.();
    expect(w[METRICS_EVAL_HOOK]).toBeUndefined();
  });

  it("the hook name is the one the live spec reads", () => {
    expect(METRICS_EVAL_HOOK).toBe("__papergraphMetricsEval");
  });
});

describe("run", () => {
  it("run uses METRIC_LABEL_TIMEOUT_S, or 120 s while it is null (R3)", async () => {
    expect(METRICS_EVAL_TIMEOUT_CEILING_S).toBe(120);
    expect(evalTimeoutS(null)).toBe(120);
    expect(evalTimeoutS(45)).toBe(45);
    const seen: number[] = [];
    const label = async (_s: unknown, _m: unknown, o: { timeoutS: number }) => (seen.push(o.timeoutS), outcome({}));
    await runMetricsEval(["90000001"], { client: client([rec("90000001", "The AUC was 0.85.")]), model: createFakeModel([]), label, adapter: async () => null });
    expect(seen).toEqual([120]); // METRIC_LABEL_TIMEOUT_S is null in the repo
  });

  it("labels every sentence of each abstract, keeps found values, sums drops and statuses, lists missing PMIDs", async () => {
    const records = [rec("90000001", "One. The AUC was 0.85. Three."), rec("90000002", "Only sentence.")];
    const sentenceCounts: number[] = [];
    let call = 0;
    const label = async (s: unknown[]) => {
      sentenceCounts.push(s.length);
      call++;
      return call === 1
        ? outcome({ metrics: [{ kind: "auc", value: 0.85, unit: null, interval: null, raw: "0.85", sentenceId: "x" }], dropped: [{ id: "a", reason: "unknown_id" }, { id: "b", reason: "auc_range" }], ms: 30 })
        : outcome({ status: "timeout", dropped: [{ id: "c", reason: "unknown_id" }], ms: 120000 });
    };
    const res = await runMetricsEval(["90000001", "90000002", "90000003"], { client: client(records), model: createFakeModel([]), label, adapter: async () => "v a" });
    expect(sentenceCounts).toEqual([3, 1]);
    expect(res.found).toEqual([{ pmid: "90000001", kind: "auc", value: 0.85, unit: null }]);
    expect(res.missingPmids).toEqual(["90000003"]);
    expect(res.callMs).toEqual([30, 120000]);
    expect(res.statuses).toEqual({ labelled: 1, timeout: 1 });
    expect(res.dropped).toEqual({ unknown_id: 2, contradicted: 0, auc_range: 1, ratio_range: 0, n_not_whole: 0, follow_up_no_unit: 0 });
    expect(res.adapter).toBe("v a");
    expect(res.modelId).toMatch(/\S/);
  });

  // ISSUE-030: a failed load must say why in the live run's error, not only "load_failed".
  it("a failed model load stops the run with the code and WebLLM's detail in the error (ISSUE-030)", async () => {
    const records = [rec("90000001", "The AUC was 0.71.")];
    const loadError = new ModelError("load_failed", undefined, "QuotaExceededError: storage is full");
    await expect(runMetricsEval(["90000001"], { client: client(records), model: createFakeModel([], { loadError }) })).rejects.toThrow(
      "model load failed: load_failed (QuotaExceededError: storage is full)",
    );
    await expect(
      runMetricsEval(["90000001"], { client: client(records), model: createFakeModel([], { loadError: new TypeError("boom") }) }),
    ).rejects.toThrow("model load failed: TypeError: boom");
  });

  it("promptSha256 is the sha256 of the label system prompt plus its schema", async () => {
    const res = await runMetricsEval([], { client: client([]), model: createFakeModel([]), adapter: async () => null });
    expect(res.promptSha256).toBe(createHash("sha256").update(LABEL_SYSTEM_PROMPT + LABEL_SCHEMA, "utf8").digest("hex"));
  });

  it("works end to end with the real labeller on a scripted model, and the result holds no text", async () => {
    const text = "The AUC was 0.85 in the invented cohort.";
    const model = createFakeModel([JSON.stringify({ labels: [{ id: "90000001:99#9", kind: "auc" }] })]);
    const res = await runMetricsEval(["90000001"], { client: client([rec("90000001", text)]), model, adapter: async () => null });
    expect(res.statuses).toEqual({ labelled: 1 });
    expect(res.dropped.unknown_id).toBe(1);
    const json = JSON.stringify(res);
    expect(json).not.toContain("invented cohort");
    expect(json).not.toContain("Invented title");
  });
});
