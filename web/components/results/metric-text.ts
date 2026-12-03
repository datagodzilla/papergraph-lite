import type { Metric } from "@/lib/evidence/metrics";

const NAMES: Record<Metric["kind"], string> = {
  auc: "AUC",
  or: "Odds ratio",
  hr: "Hazard ratio",
  rr: "Risk ratio",
  n: "Sample size",
  follow_up: "Follow-up",
};

/** Short plain text for one metric, for example "AUC 0.71 (0.69 to 0.73)". */
export function metricLabel(m: Metric): string {
  const value = m.kind === "n" ? m.value.toLocaleString("en-US") : String(m.value);
  const unit = m.unit ? ` ${m.unit}` : "";
  const ci = m.interval ? ` (${m.interval[0]} to ${m.interval[1]})` : "";
  return `${NAMES[m.kind]} ${value}${unit}${ci}`;
}
