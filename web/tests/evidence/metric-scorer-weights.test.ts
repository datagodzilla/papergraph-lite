import { describe, expect, it } from "vitest";
import weights from "@/lib/evidence/metric-scorer-weights.json";
import { FEATURE_NAMES, KINDS } from "@/lib/evidence/metric-features";
import { isScorerWeights } from "@/lib/evidence/metric-scorer";

describe("metric-scorer-weights.json (AC5)", () => {
  it("holds only known names, the six kinds and numbers", () => {
    expect(weights.version).toBe(1);
    expect(weights.features).toEqual([...FEATURE_NAMES]);
    expect(Object.keys(weights.kinds).sort()).toEqual([...KINDS].sort());
    for (const k of KINDS) {
      const m = weights.kinds[k];
      expect(Object.keys(m).sort()).toEqual(["bias", "threshold", "weights"]);
      expect(typeof m.bias).toBe("number");
      expect(m.weights).toHaveLength(FEATURE_NAMES.length);
      expect(m.weights.every((x) => typeof x === "number")).toBe(true);
      expect(m.threshold === null || typeof m.threshold === "number").toBe(true);
    }
    expect(isScorerWeights(weights)).toBe(true);
  });

  it("the placeholder never fires", () => {
    for (const k of KINDS) expect(weights.kinds[k].threshold).toBeNull();
  });

  it("a copy with an extra string field fails the check", () => {
    const top = { ...structuredClone(weights), note: "hello" };
    expect(isScorerWeights(top)).toBe(false);
    const inKind = structuredClone(weights) as unknown as { kinds: Record<string, Record<string, unknown>> };
    inKind.kinds.hr.note = "hello";
    expect(isScorerWeights(inKind)).toBe(false);
    const inWeights = structuredClone(weights) as unknown as { kinds: Record<string, { weights: unknown[] }> };
    inWeights.kinds.or.weights[0] = "x";
    expect(isScorerWeights(inWeights)).toBe(false);
    const extraFeature = { ...structuredClone(weights), features: [...weights.features, "free text"] };
    expect(isScorerWeights(extraFeature)).toBe(false);
  });
});
