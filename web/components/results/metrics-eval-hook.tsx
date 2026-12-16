// SPEC-031 D7 (M5 Task 6): the eval-only window hook that labels the abstracts of given PMIDs with the page's real
// model, so e2e/metrics-live/run.spec.ts can measure the metrics on a labelled set. It registers only where
// metricsEvalHookEnabled() is true, which is the metrics eval build (scripts/build-metrics-eval.mjs). components/results/metrics-eval-loader.tsx
// imports it only through a dynamic import() inside the flag literal, so no other build carries this module (T6-R8).
// What it returns holds PMIDs, kinds, values, units, timings, statuses, counts, hashes and ids: never text.
import { sharedModel } from "@/lib/answer/shared-model";
import { ModelError, errorDetail, type AnswerModel } from "@/lib/answer/model";
import { ANSWER_MODEL_ID, METRIC_LABEL_TIMEOUT_S, metricsEvalHookEnabled } from "@/lib/config";
import { labelMetrics, type DropReason, type LabelOutcome } from "@/lib/evidence/label-metrics";
import { LABEL_SCHEMA, LABEL_SYSTEM_PROMPT } from "@/lib/evidence/label-prompt";
import type { Metric } from "@/lib/evidence/metrics";
import { splitSentences } from "@/lib/evidence/sentences";
import { allowedFetch } from "@/lib/net";
import { PubmedClient, realNow, realSleep } from "@/lib/pubmed/client";
import type { PubmedRecord } from "@/lib/types";

export const METRICS_EVAL_HOOK = "__papergraphMetricsEval";

/**
 * T6-R4: the eval-only label timeout in seconds, used only while METRIC_LABEL_TIMEOUT_S is null. It is a ceiling that
 * keeps a stuck call from hanging the run, not a budget, and it must never reach the public build.
 */
export const METRICS_EVAL_TIMEOUT_CEILING_S = 120;

const DROP_REASONS: readonly DropReason[] = ["unknown_id", "contradicted", "auc_range", "ratio_range", "n_not_whole", "follow_up_no_unit"];

/** T6-R3: how many labels were dropped for each reason, summed over the run. */
export type DropCounts = Record<DropReason, number>;

export interface MetricsEvalResult {
  found: { pmid: string; kind: Metric["kind"]; value: number; unit: Metric["unit"] }[];
  /** PMIDs PubMed returned no record for. */
  missingPmids: string[];
  /** One entry per paper that was labelled, in the order labelled. */
  callMs: number[];
  /** How many papers ended in each label status (labelled, no_candidates, unreadable, timeout, error). */
  statuses: Record<string, number>;
  dropped: DropCounts;
  modelId: string;
  adapter: string | null;
  promptSha256: string;
}

export interface MetricsEvalHook {
  run(pmids: string[]): Promise<MetricsEvalResult>;
}

/** The labelling budget in seconds: the configured one, or the eval-only ceiling while it is null (T6-R4). */
export function evalTimeoutS(configured: number | null): number {
  return configured ?? METRICS_EVAL_TIMEOUT_CEILING_S;
}

async function sha256Hex(text: string): Promise<string> {
  const bytes = new TextEncoder().encode(text);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** The WebGPU adapter Chrome reports to the page, as "vendor architecture", or null (no navigator.gpu, or no adapter). */
async function pageAdapter(): Promise<string | null> {
  try {
    const gpu = (navigator as unknown as { gpu?: { requestAdapter: () => Promise<{ info?: { vendor?: string; architecture?: string } } | null> } }).gpu;
    const info = (await gpu?.requestAdapter())?.info;
    return info ? `${info.vendor ?? ""} ${info.architecture ?? ""}`.trim() : null;
  } catch {
    return null;
  }
}

export interface MetricsEvalDeps {
  client: { fetchRecords(pmids: string[], signal?: AbortSignal): Promise<PubmedRecord[]> };
  model: AnswerModel;
  /** Tests pass a stand-in. */
  label?: (sentences: ReturnType<typeof splitSentences>, model: AnswerModel, opts: { timeoutS: number }) => Promise<LabelOutcome>;
  adapter?: () => Promise<string | null>;
}

/**
 * Labels every sentence of each PMID's abstract (the same input `extract` and the rule baseline use, T6-R2) with the
 * model, one paper per call, and gathers what the scorer needs. The model loads first (no-op when it already has).
 */
export async function runMetricsEval(pmids: string[], deps: MetricsEvalDeps): Promise<MetricsEvalResult> {
  const label = deps.label ?? labelMetrics;
  const timeoutS = evalTimeoutS(METRIC_LABEL_TIMEOUT_S);
  const wanted = [...new Set(pmids)];
  const records = wanted.length > 0 ? await deps.client.fetchRecords(wanted) : [];
  const byPmid = new Map(records.map((r) => [r.pmid, r]));
  const missingPmids = wanted.filter((p) => !byPmid.has(p));
  if (records.length > 0) {
    try {
      await deps.model.load(() => {});
    } catch (err) {
      // ISSUE-030: say why, so the live run's error names WebLLM's own failure, not only "load_failed".
      const why = err instanceof ModelError ? `${err.code}${err.detail ? ` (${err.detail})` : ""}` : errorDetail(err);
      throw new Error(`model load failed: ${why}`);
    }
  }

  const found: MetricsEvalResult["found"] = [];
  const callMs: number[] = [];
  const statuses: Record<string, number> = {};
  const dropped = Object.fromEntries(DROP_REASONS.map((r) => [r, 0])) as DropCounts;
  for (const pmid of wanted) {
    const record = byPmid.get(pmid);
    if (!record) continue;
    const out = await label(splitSentences(record), deps.model, { timeoutS });
    for (const m of out.metrics) found.push({ pmid, kind: m.kind, value: m.value, unit: m.unit });
    callMs.push(out.ms);
    statuses[out.status] = (statuses[out.status] ?? 0) + 1;
    for (const d of out.dropped) dropped[d.reason] += 1;
  }
  return {
    found,
    missingPmids,
    callMs,
    statuses,
    dropped,
    modelId: ANSWER_MODEL_ID,
    adapter: await (deps.adapter ?? pageAdapter)(),
    promptSha256: await sha256Hex(LABEL_SYSTEM_PROMPT + LABEL_SCHEMA),
  };
}

/**
 * Puts the hook on `target` when `enabled` (default: metricsEvalHookEnabled()) and returns the cleanup; returns null and
 * touches nothing otherwise.
 */
export function registerMetricsEvalHook(
  target: Record<string, unknown>,
  enabled: boolean = metricsEvalHookEnabled(),
): (() => void) | null {
  if (!enabled) return null;
  const hook: MetricsEvalHook = {
    run: (pmids) =>
      runMetricsEval(pmids, {
        client: new PubmedClient({ fetch: allowedFetch, now: realNow, sleep: realSleep }),
        model: sharedModel(),
      }),
  };
  target[METRICS_EVAL_HOOK] = hook;
  return () => {
    delete target[METRICS_EVAL_HOOK];
  };
}
