import { LABEL_SCHEMA, buildLabelMessages, labelMaxTokens, parseLabels, promptIds } from "@/lib/evidence/label-prompt";
import { listCandidates, type Candidate } from "@/lib/evidence/candidates";
import type { Metric } from "@/lib/evidence/metrics";
import type { EvidenceSentence } from "@/lib/evidence/sentences";
import type { AnswerModel } from "@/lib/answer/model";

/** SPEC-031 D3: why a label was dropped. `follow_up_no_unit` is a follow_up on a number with no duration word. */
export type DropReason = "unknown_id" | "contradicted" | "auc_range" | "ratio_range" | "n_not_whole" | "follow_up_no_unit";

export interface LabelOutcome {
  /** Value, interval and raw come from the candidate (never the reply); unit is its duration for follow_up only. */
  metrics: Metric[];
  dropped: { id: string; reason: DropReason }[];
  status: "labelled" | "no_candidates" | "unreadable" | "timeout" | "error";
  ms: number;
}

const SAME_VALUE = 1e-9;
const RATIOS: readonly Metric["kind"][] = ["or", "hr", "rr"];

/** The per-kind check (SPEC-031 D3), or null when the label passes. */
function kindCheck(kind: Metric["kind"], c: Candidate): DropReason | null {
  if (kind === "auc") return c.value < 0 || c.value > 1 ? "auc_range" : null;
  if (RATIOS.includes(kind)) {
    if (c.value <= 0) return "ratio_range";
    if (c.interval && (c.value < c.interval[0] || c.value > c.interval[1])) return "ratio_range";
    return null;
  }
  if (kind === "n") {
    return c.interval !== null || c.hasDecimal || !Number.isInteger(c.value) || c.value < 1 ? "n_not_whole" : null;
  }
  return c.duration === null ? "follow_up_no_unit" : null;
}

/**
 * SPEC-031 D3, D9: label every candidate number in one paper with one model call, then check each label in code.
 * The model only names a kind for a candidate ID; the metric's value, interval and raw text come from the candidate.
 * Checks run in this order: unknown ID, a candidate labelled with two kinds (both dropped), the kind's own check.
 * A value labelled twice (same kind, value and unit) is kept once, the first in text order. No candidates means no
 * model call. The timer starts when the call begins on the engine (`onStart`), so time spent queued behind another call counts against neither it nor `ms`. A timer aborts the call after `timeoutS` (status "timeout"); an abort by the caller's signal or any
 * other failure gives "error". No path throws.
 */
export async function labelMetrics(
  sentences: EvidenceSentence[],
  model: AnswerModel,
  opts: { timeoutS: number; signal?: AbortSignal; now?: () => number },
): Promise<LabelOutcome> {
  const now = opts.now ?? (() => performance.now());
  const candidates = sentences.flatMap(listCandidates);
  if (candidates.length === 0) return { metrics: [], dropped: [], status: "no_candidates", ms: 0 };

  // The budget and the clock start when the call begins on the engine (onStart), not while it waits in a queue.
  let started: number | null = null;
  const elapsed = () => (started === null ? 0 : now() - started);
  const ctl = new AbortController();
  let timedOut = false;
  const onCallerAbort = () => ctl.abort();
  if (opts.signal?.aborted) ctl.abort();
  else opts.signal?.addEventListener("abort", onCallerAbort, { once: true });
  let timer: ReturnType<typeof setTimeout> | undefined;
  const onStart = () => {
    if (started !== null) return;
    started = now();
    timer = setTimeout(() => {
      timedOut = true;
      ctl.abort();
    }, opts.timeoutS * 1000);
  };

  let text: string;
  try {
    text = await model.generate(buildLabelMessages(sentences, candidates), {
      maxTokens: labelMaxTokens(candidates.length),
      signal: ctl.signal,
      schema: LABEL_SCHEMA,
      onStart,
    });
  } catch {
    const ms = elapsed();
    return { metrics: [], dropped: [], status: timedOut && !opts.signal?.aborted ? "timeout" : "error", ms };
  } finally {
    if (timer !== undefined) clearTimeout(timer);
    opts.signal?.removeEventListener("abort", onCallerAbort);
  }
  const ms = elapsed();

  const labels = parseLabels(text);
  if (labels === null) return { metrics: [], dropped: [], status: "unreadable", ms };

  // The reply names prompt IDs (c1, c2, ...); map each back to its candidate. Anything else is unknown.
  const byPromptId = new Map([...promptIds(candidates)].map(([id, pid]) => [pid, candidates.find((c) => c.id === id)!]));
  const kindsById = new Map<string, Set<Metric["kind"]>>();
  for (const l of labels) {
    const c = byPromptId.get(l.id);
    if (!c) continue;
    const set = kindsById.get(c.id) ?? new Set<Metric["kind"]>();
    set.add(l.kind);
    kindsById.set(c.id, set);
  }

  // Dropped labels name the candidate's own ID; an unknown one keeps what the model wrote.
  const dropped: LabelOutcome["dropped"] = [];
  const passed = new Map<string, { c: Candidate; kind: Metric["kind"] }>();
  for (const l of labels) {
    const c = byPromptId.get(l.id);
    if (!c) {
      dropped.push({ id: l.id, reason: "unknown_id" });
      continue;
    }
    if ((kindsById.get(c.id)?.size ?? 0) > 1) {
      dropped.push({ id: c.id, reason: "contradicted" });
      continue;
    }
    const reason = kindCheck(l.kind, c);
    if (reason) dropped.push({ id: c.id, reason });
    else passed.set(c.id, { c, kind: l.kind });
  }

  // Text order: the candidates' order (sentence order as passed, then position in the sentence).
  const metrics: Metric[] = [];
  for (const c of candidates) {
    const hit = passed.get(c.id);
    if (!hit) continue;
    const unit = hit.kind === "follow_up" ? c.duration : null;
    const repeat = metrics.some(
      (m) => m.kind === hit.kind && m.unit === unit && Math.abs(m.value - c.value) <= SAME_VALUE,
    );
    if (repeat) continue;
    metrics.push({ kind: hit.kind, value: c.value, unit, interval: c.interval, raw: c.raw, sentenceId: c.sentenceId });
  }
  return { metrics, dropped, status: "labelled", ms };
}
