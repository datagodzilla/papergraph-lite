import type { Metric } from "@/lib/evidence/metrics";

/** SPEC-030 D4: the display name of each kind (also the table's Score column). */
export const NAMES: Record<Metric["kind"], string> = {
  auc: "AUC",
  or: "Odds ratio",
  hr: "Hazard ratio",
  rr: "Risk ratio",
  n: "Sample size",
  follow_up: "Follow-up",
};

/** The value text of a metric with its unit, for example "27,714" or "2.4 years" (SPEC-030 D1). */
export function formatMetricValue(m: Pick<Metric, "kind" | "value" | "unit">): string {
  const value = m.kind === "n" ? m.value.toLocaleString("en-US") : String(m.value);
  if (!m.unit) return value;
  // The extractor stores "years" for "1 year" too; a value of exactly 1 reads in the singular (review M1).
  return `${value} ${m.value === 1 ? m.unit.replace(/s$/, "") : m.unit}`;
}

/** Short plain text for one metric, for example "AUC 0.71 (0.69 to 0.73)". */
export function metricLabel(m: Metric): string {
  const ci = m.interval ? ` (${m.interval[0]} to ${m.interval[1]})` : "";
  return `${NAMES[m.kind]} ${formatMetricValue(m)}${ci}`;
}
