import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { FEATURE_NAMES, KINDS, type MetricKind } from "@/lib/evidence/metric-features";
import { pickMetrics, type KindModel, type ScorerWeights } from "@/lib/evidence/metric-scorer";
import { weightsSha256 } from "@/lib/evidence/metric-scorer-hash";
import type { EvidenceSentence } from "@/lib/evidence/sentences";

const sent = (text: string, id = "12345678:1"): EvidenceSentence => ({ id, pmid: id.split(":")[0], section: null, text });
const logit = (p: number): number => Math.log(p / (1 - p));

/** Weights whose score for a kind is the same for every candidate: sigmoid(bias) = p. */
function flat(spec: Partial<Record<MetricKind, { p: number; threshold: number | null }>>): ScorerWeights {
  const kinds = {} as Record<MetricKind, KindModel>;
  for (const k of KINDS) {
    const s = spec[k];
    kinds[k] = { bias: s ? logit(s.p) : 0, weights: FEATURE_NAMES.map(() => 0), threshold: s ? s.threshold : null };
  }
  return { version: 1, features: [...FEATURE_NAMES], kinds };
}

describe("pickMetrics", () => {
  it("picks the kind furthest above its threshold", () => {
    const w = flat({ hr: { p: 0.9, threshold: 0.6 }, or: { p: 0.95, threshold: 0.9 } });
    const m = pickMetrics([sent("HR 0.79 (95% CI 0.72-0.87)")], w);
    expect(m).toHaveLength(1);
    expect(m[0].kind).toBe("hr");
    expect(m[0].value).toBe(0.79);
    expect(m[0].interval).toEqual([0.72, 0.87]);
    expect(m[0].sentenceId).toBe("12345678:1");
    expect(m[0].unit).toBeNull();
  });

  it("drops a candidate below every threshold", () => {
    const w = flat({ hr: { p: 0.5, threshold: 0.6 }, or: { p: 0.7, threshold: 0.9 } });
    expect(pickMetrics([sent("HR 0.79 (95% CI 0.72-0.87)")], w)).toEqual([]);
  });

  it("fires at exactly the threshold", () => {
    const w = flat({ hr: { p: 0.75, threshold: 1 / (1 + Math.exp(-logit(0.75))) } });
    expect(pickMetrics([sent("HR 0.79 (95% CI 0.72-0.87)")], w)).toHaveLength(1);
  });

  it("a kind with threshold null never fires", () => {
    const w = flat({ hr: { p: 0.999, threshold: null } });
    expect(pickMetrics([sent("HR 0.79 (95% CI 0.72-0.87)")], w)).toEqual([]);
  });

  it("applies the SPEC-031 D3 checks to the picked kind, with no fallback", () => {
    const auc = flat({ auc: { p: 0.99, threshold: 0.5 }, or: { p: 0.6, threshold: 0.5 } });
    expect(pickMetrics([sent("The AUC was 1.4")], auc)).toEqual([]);
    const n = flat({ n: { p: 0.99, threshold: 0.5 } });
    expect(pickMetrics([sent("We enrolled 12.5 patients")], n)).toEqual([]);
    expect(pickMetrics([sent("We enrolled 120 patients")], n).map((x) => x.value)).toEqual([120]);
  });

  it("keeps a repeated value once per paper, the first in text order", () => {
    const w = flat({ hr: { p: 0.9, threshold: 0.5 } });
    const m = pickMetrics([sent("HR 0.79", "12345678:1"), sent("The HR 0.79 again", "12345678:2"), sent("HR 0.81", "12345678:3")], w);
    expect(m.map((x) => [x.value, x.sentenceId])).toEqual([[0.79, "12345678:1"], [0.81, "12345678:3"]]);
  });

  it("returns [] for no sentences or no candidates", () => {
    const w = flat({ hr: { p: 0.9, threshold: 0.5 } });
    expect(pickMetrics([], w)).toEqual([]);
    expect(pickMetrics([sent("No numbers here at all")], w)).toEqual([]);
  });

  it("follow_up takes its unit from the duration word", () => {
    const w = flat({ follow_up: { p: 0.9, threshold: 0.5 } });
    const m = pickMetrics([sent("Patients were followed for 4 years")], w);
    expect(m).toHaveLength(1);
    expect(m[0]).toMatchObject({ kind: "follow_up", value: 4, unit: "years" });
    expect(pickMetrics([sent("Patients were followed 4 times")], w)).toEqual([]);
  });

  it("the same value with a different unit is kept", () => {
    const w = flat({ follow_up: { p: 0.9, threshold: 0.5 } });
    const m = pickMetrics([sent("followed for 6 months", "12345678:1"), sent("followed for 6 years", "12345678:2")], w);
    expect(m.map((x) => x.unit)).toEqual(["months", "years"]);
  });

  it("the committed placeholder picks nothing", () => {
    expect(pickMetrics([sent("HR 0.79 (95% CI 0.72-0.87)")])).toEqual([]);
  });
});

describe("weightsSha256", () => {
  const w = flat({ hr: { p: 0.9, threshold: 0.6 } });
  it("is the sha256 of the JSON text", () => {
    expect(weightsSha256(w)).toBe(createHash("sha256").update(JSON.stringify(w)).digest("hex"));
  });
  it("changes when one weight changes", () => {
    const w2 = structuredClone(w);
    w2.kinds.hr.weights[3] = 0.5;
    expect(weightsSha256(w2)).not.toBe(weightsSha256(w));
  });
});

describe("browser safety", () => {
  it("metric-scorer.ts and metric-checks.ts have no Node or trainer imports", () => {
    for (const f of ["metric-scorer.ts", "metric-checks.ts"]) {
      const src = readFileSync(`lib/evidence/${f}`, "utf8");
      const bad = [...src.matchAll(/^\s*(?:import|export)\s+(?!type\b)[^;]*?from\s+["']([^"']+)["']/gm)]
        .map((m) => m[1])
        .filter((s) => s.startsWith("node:") || s === "@/lib/scoring" || s === "@/lib/scoring-run" || s === "@/lib/evidence/train-metric-scorer");
      expect(bad, f).toEqual([]);
    }
  });
});
