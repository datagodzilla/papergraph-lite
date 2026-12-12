// SPEC-001 §6 (MedCPT row): nDCG@10 from Max's 0 to 2 ratings. Gain 2^rel − 1, discount log2(position + 1).
import { describe, expect, it } from "vitest";

import { ndcgAt } from "@/lib/rank/ndcg";

describe("ndcgAt", () => {
  it("is 1 for a list already in the best order", () => {
    expect(ndcgAt([2, 1, 0], 10)).toBe(1);
  });

  it("is 0 when nothing is relevant, and for an empty list", () => {
    expect(ndcgAt([0, 0, 0], 10)).toBe(0);
    expect(ndcgAt([], 10)).toBe(0);
  });

  it("matches the hand-computed value for a relevant paper in second place", () => {
    // DCG = 0/log2(2) + 3/log2(3); ideal DCG = 3/log2(2) + 0 = 3.
    expect(ndcgAt([0, 2], 2)).toBeCloseTo(3 / Math.log2(3) / 3, 12);
  });

  it("counts only the first k positions, for the list and for the ideal", () => {
    expect(ndcgAt([0, 0, 2], 2)).toBe(0);
    // The ideal of the first 2 shown is taken from all gains, so a relevant paper below k still lowers the score.
    // DCG = 1/log2(2) = 1; ideal top 2 = [2, 1]: 3/log2(2) + 1/log2(3).
    expect(ndcgAt([1, 0, 2], 2)).toBeCloseTo(1 / (3 + 1 / Math.log2(3)), 12);
  });
});
