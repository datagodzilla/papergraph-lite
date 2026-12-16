import { kindCheck } from "@/lib/evidence/metric-checks";
import { FEATURE_NAMES, KINDS, paperFeatures, type MetricKind } from "@/lib/evidence/metric-features";
import type { Metric } from "@/lib/evidence/metrics";
import type { EvidenceSentence } from "@/lib/evidence/sentences";
import defaultWeights from "@/lib/evidence/metric-scorer-weights.json";

// Browser-safe on purpose (SPEC-033 D4): no `node:` imports and nothing from the trainer or `@/lib/scoring`.

export interface KindModel {
  bias: number;
  /** Aligned with `ScorerWeights.features`. */
  weights: number[];
  /** Lowest score that fires the kind, or null when the kind never fires. */
  threshold: number | null;
}
export interface ScorerWeights {
  version: 1;
  features: string[];
  kinds: Record<MetricKind, KindModel>;
}

const SAME_VALUE = 1e-9;
export const sigmoid = (z: number): number => 1 / (1 + Math.exp(-z));

/** Probability that a candidate with these features is a metric of this kind; names outside `vocab` are ignored. */
export function scoreOf(model: KindModel, features: string[], vocab: string[]): number {
  let z = model.bias;
  for (const f of features) {
    const i = vocab.indexOf(f);
    if (i >= 0) z += model.weights[i];
  }
  return sigmoid(z);
}

/** AC5: true only for the exact shape of `ScorerWeights` with the known feature names, six kinds and numbers. */
export function isScorerWeights(x: unknown): x is ScorerWeights {
  const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
  const sameKeys = (o: Record<string, unknown>, keys: readonly string[]) =>
    Object.keys(o).length === keys.length && keys.every((k) => k in o);
  const num = (v: unknown) => typeof v === "number" && Number.isFinite(v);
  if (!isObj(x) || !sameKeys(x, ["version", "features", "kinds"]) || x.version !== 1) return false;
  const { features, kinds } = x;
  if (!Array.isArray(features) || features.length !== FEATURE_NAMES.length) return false;
  if (!features.every((f, i) => f === FEATURE_NAMES[i])) return false;
  if (!isObj(kinds) || !sameKeys(kinds, KINDS)) return false;
  return KINDS.every((k) => {
    const m = kinds[k];
    return (
      isObj(m) &&
      sameKeys(m, ["bias", "weights", "threshold"]) &&
      num(m.bias) &&
      Array.isArray(m.weights) &&
      m.weights.length === FEATURE_NAMES.length &&
      m.weights.every(num) &&
      (m.threshold === null || num(m.threshold))
    );
  });
}

/**
 * SPEC-033 D4: score every candidate number for each kind; a kind clears when score >= its threshold (a null
 * threshold never clears). Among the kinds that clear, take the one furthest above its threshold (score / threshold),
 * then run that kind's check (no fallback to another kind). Value, interval and raw come from the candidate; unit is
 * its duration word for follow_up only. A repeat (same kind, same unit, same value) is kept once, first in text order.
 */
export function pickMetrics(sentences: EvidenceSentence[], weights: ScorerWeights = defaultWeights as ScorerWeights): Metric[] {
  const out: Metric[] = [];
  for (const { candidate: c, features } of paperFeatures(sentences)) {
    let best: MetricKind | null = null;
    let bestRatio = -Infinity;
    for (const kind of KINDS) {
      const m = weights.kinds[kind];
      if (m.threshold === null) continue;
      const s = scoreOf(m, features, weights.features);
      if (s < m.threshold) continue;
      const ratio = m.threshold > 0 ? s / m.threshold : Infinity;
      if (ratio > bestRatio) {
        best = kind;
        bestRatio = ratio;
      }
    }
    if (best === null || kindCheck(best, c) !== null) continue;
    const unit = best === "follow_up" ? c.duration : null;
    const kind = best;
    if (out.some((m) => m.kind === kind && m.unit === unit && Math.abs(m.value - c.value) <= SAME_VALUE)) continue;
    out.push({ kind, value: c.value, unit, interval: c.interval, raw: c.raw, sentenceId: c.sentenceId });
  }
  return out;
}
