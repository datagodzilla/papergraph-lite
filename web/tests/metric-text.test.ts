import { describe, expect, it } from "vitest";
import { formatMetricValue, metricLabel } from "@/components/results/metric-text";

describe("formatMetricValue (SPEC-030 D1)", () => {
  it("writes a plain value, a grouped sample size, and a unit after the value", () => {
    expect(formatMetricValue({ kind: "auc", value: 0.71, unit: null })).toBe("0.71");
    expect(formatMetricValue({ kind: "n", value: 27714, unit: null })).toBe("27,714");
    expect(formatMetricValue({ kind: "follow_up", value: 2.4, unit: "years" })).toBe("2.4 years");
    expect(formatMetricValue({ kind: "follow_up", value: 6, unit: "months" })).toBe("6 months");
    expect(formatMetricValue({ kind: "follow_up", value: 30, unit: "days" })).toBe("30 days");
  });

  it("uses the singular unit for a value of exactly 1 (review M1)", () => {
    expect(formatMetricValue({ kind: "follow_up", value: 1, unit: "years" })).toBe("1 year");
    expect(formatMetricValue({ kind: "follow_up", value: 1, unit: "months" })).toBe("1 month");
    expect(formatMetricValue({ kind: "follow_up", value: 1, unit: "days" })).toBe("1 day");
  });

  it("keeps the plural for values near 1 and for 0", () => {
    expect(formatMetricValue({ kind: "follow_up", value: 1.5, unit: "years" })).toBe("1.5 years");
    expect(formatMetricValue({ kind: "follow_up", value: 0.5, unit: "years" })).toBe("0.5 years");
    expect(formatMetricValue({ kind: "follow_up", value: 0, unit: "months" })).toBe("0 months");
  });

  it("reads the same in a metric label", () => {
    const m = { kind: "follow_up" as const, value: 1, unit: "years" as const, interval: null, raw: "1 year", sentenceId: "x" };
    expect(metricLabel(m)).toBe("Follow-up 1 year");
  });
});
