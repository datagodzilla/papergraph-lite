import { describe, expect, it } from "vitest";
import type { Candidate } from "@/lib/evidence/candidates";
import { FEATURE_NAMES, type FeaturedCandidate } from "@/lib/evidence/metric-features";
import {
  FOLDS,
  MIN_POSITIVES,
  PRECISION_FLOOR,
  labelPaper,
  scoreOf,
  trainScorer,
  type TrainingPaper,
} from "@/lib/evidence/train-metric-scorer";

const vocab = [...FEATURE_NAMES];

const cand = (value: number, k = 1): Candidate => ({
  id: `90000000:1#${k}`,
  sentenceId: "90000000:1",
  start: 0,
  raw: String(value),
  value,
  interval: null,
  duration: null,
  hasDecimal: true,
});
const featured = (value: number, features: string[], k = 1): FeaturedCandidate => ({ candidate: cand(value, k), features });

/** 20 synthetic papers; the first `orPositives` of them carry one `or` positive, all carry one `hr` positive. */
function fixture(orPositives = 12): TrainingPaper[] {
  return Array.from({ length: 20 }, (_, i) => {
    const pmid = String(90000001 + i);
    const items: TrainingPaper["items"] = [
      {
        features: i === 19 ? ["cue:hr:d0-1", "pattern:hr", "shape:dp2", "shape:ge1000"] : ["cue:hr:d0-1", "pattern:hr", "shape:dp2"],
        positive: ["hr"],
      },
      { features: ["shape:dp2", "after:duration"], positive: [] },
      { features: ["shape:lt1", "after:population"], positive: [] },
    ];
    if (i < orPositives) items.push({ features: ["cue:or:d0-1", "pattern:or", "shape:dp1"], positive: ["or"] });
    else items.push({ features: ["shape:dp1", "after:outcome"], positive: [] });
    return { pmid, items };
  });
}

describe("labelPaper", () => {
  it("marks every matching candidate positive, for the labelled kind only", () => {
    const paper = labelPaper(
      "90000001",
      [featured(0.79, ["cue:hr:d0-1"], 1), featured(0.79, ["cue:or:d2-4"], 2), featured(12, ["shape:1to10"], 3)],
      [{ kind: "hr", value: 0.79 }],
    );
    expect(paper.pmid).toBe("90000001");
    expect(paper.items).toEqual([
      { features: ["cue:hr:d0-1"], positive: ["hr"] },
      { features: ["cue:or:d2-4"], positive: ["hr"] },
      { features: ["shape:1to10"], positive: [] },
    ]);
  });

  it("allows one candidate to be positive for several kinds, and matches within 1e-9", () => {
    const paper = labelPaper("90000002", [featured(0.1 + 0.2, [])], [
      { kind: "or", value: 0.3 },
      { kind: "rr", value: 0.3 },
    ]);
    expect(paper.items[0].positive).toEqual(["or", "rr"]);
  });
});

describe("trainScorer", () => {
  it("is deterministic and rounds every number to 6 decimal places", () => {
    const a = JSON.stringify(trainScorer(fixture()));
    const b = JSON.stringify(trainScorer(fixture()));
    expect(a).toBe(b);
    const model = trainScorer(fixture());
    expect(model.version).toBe(1);
    expect(model.features).toEqual(vocab);
    const numbers = Object.values(model.kinds).flatMap((k) => [k.bias, ...k.weights, ...(k.threshold === null ? [] : [k.threshold])]);
    for (const x of numbers) {
      expect(Math.round(x * 1e6) / 1e6).toBe(x);
      expect(Object.is(x, -0)).toBe(false);
    }
    for (const k of Object.values(model.kinds)) expect(k.weights).toHaveLength(vocab.length);
  });

  it("separates the fixture: every positive hr item scores above every negative", () => {
    const papers = fixture();
    const model = trainScorer(papers).kinds.hr;
    const scores = papers.flatMap((p) => p.items.map((it) => ({ s: scoreOf(model, it.features, vocab), pos: it.positive.includes("hr") })));
    const lowestPositive = Math.min(...scores.filter((x) => x.pos).map((x) => x.s));
    const highestNegative = Math.max(...scores.filter((x) => !x.pos).map((x) => x.s));
    expect(lowestPositive).toBeGreaterThan(highestNegative);
  });

  it("ignores feature names that are not in the vocabulary", () => {
    const papers = fixture();
    const noisy = papers.map((p) => ({ ...p, items: p.items.map((it) => ({ ...it, features: [...it.features, "not:a:feature"] })) }));
    expect(trainScorer(noisy)).toEqual(trainScorer(papers));
  });

  it("sets each threshold from out-of-fold scores", () => {
    const papers = fixture();
    const sorted = [...papers].sort((a, b) => (a.pmid < b.pmid ? -1 : a.pmid > b.pmid ? 1 : 0));
    // Papers in the same fold share a training set, so train once per fold (ISSUE-031: one train per paper timed out in CI).
    const foldModels = Array.from({ length: FOLDS }, (_, f) => trainScorer(sorted.filter((_, j) => j % FOLDS !== f)).kinds.hr);
    const oof: { s: number; pos: boolean }[] = [];
    sorted.forEach((paper, i) => {
      const m = foldModels[i % FOLDS];
      for (const it of paper.items) oof.push({ s: scoreOf(m, it.features, vocab), pos: it.positive.includes("hr") });
    });
    // Lowest t whose precision, and that of every higher candidate threshold, is at least the floor.
    const candidates = [...new Set(oof.map((x) => x.s))].sort((a, b) => b - a);
    let expected: number | null = null;
    for (const t of candidates) {
      const hit = oof.filter((x) => x.s >= t);
      if (hit.filter((x) => x.pos).length / hit.length < PRECISION_FLOOR) break;
      expected = t;
    }
    const full = trainScorer(papers).kinds.hr;
    expect(expected).not.toBeNull();
    expect(full.threshold).toBeCloseTo(expected as number, 5);

    // The paper whose feature appears nowhere else scores differently out of fold than in sample.
    const lone = papers[19].items[0];
    const loneFold = 19 % FOLDS;
    const without = foldModels[loneFold];
    expect(scoreOf(without, lone.features, vocab)).not.toBeCloseTo(scoreOf(full, lone.features, vocab), 6);
  });

  it("switches off a thin kind: 9 positives give null, 10 give a number", () => {
    expect(MIN_POSITIVES).toBe(10);
    expect(trainScorer(fixture(9)).kinds.or.threshold).toBeNull();
    const ten = trainScorer(fixture(10)).kinds.or.threshold;
    expect(typeof ten).toBe("number");
  });

  it("gives null for a kind with no positives and survives fewer papers than folds", () => {
    const model = trainScorer(fixture().slice(0, 3));
    expect(model.kinds.auc.threshold).toBeNull();
    expect(model.kinds.auc.weights.every((w) => w <= 0)).toBe(true);
    expect(trainScorer([]).kinds.hr.threshold).toBeNull();
  });
});
