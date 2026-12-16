import { FEATURE_NAMES, KINDS, type FeaturedCandidate, type MetricKind } from "@/lib/evidence/metric-features";
import { valuesEqual } from "@/lib/scoring";

/** Training constants (SPEC-033 D3, D4). Changing one after the first scored held-out run counts against the D5 cap. */
export const STEPS = 2000;
export const LEARNING_RATE = 0.5;
export const L2 = 0.01;
export const FOLDS = 5;
export const PRECISION_FLOOR = 0.98;
export const MIN_POSITIVES = 10;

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
export interface TrainingPaper {
  pmid: string;
  items: { features: string[]; positive: MetricKind[] }[];
}

/** Marks each candidate positive for every kind whose label has the same value (the `score:metrics` matching rule). */
export function labelPaper(
  pmid: string,
  featured: FeaturedCandidate[],
  labels: { kind: MetricKind; value: number }[],
): TrainingPaper {
  return {
    pmid,
    items: featured.map((f) => ({
      features: f.features,
      positive: KINDS.filter((k) => labels.some((l) => l.kind === k && valuesEqual(f.candidate.value, l.value))),
    })),
  };
}

const sigmoid = (z: number): number => 1 / (1 + Math.exp(-z));
const round6 = (x: number): number => Math.round(x * 1e6) / 1e6 + 0; // `+ 0` turns -0 into 0

/** Probability that a candidate with these features is a metric of this kind; names outside `vocab` are ignored. */
export function scoreOf(model: KindModel, features: string[], vocab: string[]): number {
  let z = model.bias;
  for (const f of features) {
    const i = vocab.indexOf(f);
    if (i >= 0) z += model.weights[i];
  }
  return sigmoid(z);
}

/** One training row: sorted indices into `FEATURE_NAMES`, and the label for the kind being fitted. */
interface Row {
  idx: number[];
  y: 0 | 1;
}

const INDEX = new Map(FEATURE_NAMES.map((f, i) => [f, i]));

function rowsFor(papers: TrainingPaper[], kind: MetricKind): Row[] {
  return papers.flatMap((p) =>
    p.items.map((it) => ({
      idx: [...new Set(it.features.map((f) => INDEX.get(f)).filter((i): i is number => i !== undefined))].sort((a, b) => a - b),
      y: (it.positive.includes(kind) ? 1 : 0) as 0 | 1,
    })),
  );
}

/** Batch gradient descent on mean log loss + L2 * ||w||^2 (bias not regularised), from zero, in fixed row order. */
function fit(rows: Row[]): { bias: number; weights: number[] } {
  const w = new Array<number>(FEATURE_NAMES.length).fill(0);
  let bias = 0;
  const n = rows.length;
  if (n === 0) return { bias, weights: w };
  const grad = new Array<number>(w.length);
  for (let step = 0; step < STEPS; step++) {
    grad.fill(0);
    let gBias = 0;
    for (const r of rows) {
      let z = bias;
      for (const i of r.idx) z += w[i];
      const err = sigmoid(z) - r.y;
      gBias += err;
      for (const i of r.idx) grad[i] += err;
    }
    bias -= (LEARNING_RATE * gBias) / n;
    for (let i = 0; i < w.length; i++) w[i] -= LEARNING_RATE * (grad[i] / n + 2 * L2 * w[i]);
  }
  return { bias, weights: w };
}

const scoreRow = (m: { bias: number; weights: number[] }, r: Row): number => {
  let z = m.bias;
  for (const i of r.idx) z += m.weights[i];
  return sigmoid(z);
};

/** Lowest score whose precision, and that of every higher candidate threshold, is at least the floor. */
function pickThreshold(scored: { s: number; y: 0 | 1 }[]): number | null {
  if (scored.filter((x) => x.y === 1).length < MIN_POSITIVES) return null;
  const sorted = [...scored].sort((a, b) => b.s - a.s);
  let tp = 0;
  let chosen: number | null = null;
  for (let i = 0; i < sorted.length; ) {
    const t = sorted[i].s;
    let j = i;
    while (j < sorted.length && sorted[j].s === t) {
      tp += sorted[j].y;
      j++;
    }
    if (tp / j < PRECISION_FLOOR) break;
    chosen = t;
    i = j;
  }
  return chosen;
}

/** One model per kind: weights from all papers, threshold from 5-fold out-of-fold scores (folds by sorted PMID). */
export function trainScorer(papers: TrainingPaper[]): ScorerWeights {
  const sorted = [...papers].sort((a, b) => (a.pmid < b.pmid ? -1 : a.pmid > b.pmid ? 1 : 0));
  const kinds = {} as Record<MetricKind, KindModel>;
  for (const kind of KINDS) {
    const full = fit(rowsFor(sorted, kind));
    const oof: { s: number; y: 0 | 1 }[] = [];
    for (let f = 0; f < FOLDS; f++) {
      const held = sorted.filter((_, i) => i % FOLDS === f);
      if (held.length === 0) continue;
      const m = fit(rowsFor(sorted.filter((_, i) => i % FOLDS !== f), kind));
      for (const r of rowsFor(held, kind)) oof.push({ s: scoreRow(m, r), y: r.y });
    }
    const threshold = pickThreshold(oof);
    kinds[kind] = {
      bias: round6(full.bias),
      weights: full.weights.map(round6),
      threshold: threshold === null ? null : round6(threshold),
    };
  }
  return { version: 1, features: [...FEATURE_NAMES], kinds };
}
