import type { AnswerFindings, FindingGroup } from "@/lib/answer/findings";
import { formatMetricValue } from "@/components/results/metric-text";
import type { Metric } from "@/lib/evidence/metrics";

/** SPEC-030 D3: the label shown with the summary. */
export const SUMMARY_LABEL = "Summary written by code from the scores in the quoted sentences, not by the AI model.";

/** SPEC-030 S4: article and name for each kind, as in "reports a hazard ratio". */
const PROSE: Record<Metric["kind"], string> = {
  auc: "an AUC",
  hr: "a hazard ratio",
  or: "an odds ratio",
  rr: "a risk ratio",
  n: "a sample size",
  follow_up: "a follow-up",
};

const plural = (n: number, one: string, many: string): string => (n === 1 ? one : many);
const subject = (n: number): string => (n === 1 ? "One quoted sentence reports" : `${n} quoted sentences report`);

function groupSentence(g: FindingGroup): string {
  const name = PROSE[g.kind];
  if (g.low === g.high) return `${subject(g.quotes)} ${name} of ${formatMetricValue({ kind: g.kind, value: g.low, unit: g.unit })}.`;
  // The unit of a follow-up range is written once, after the high end.
  const low = formatMetricValue({ kind: g.kind, value: g.low, unit: null });
  const high = formatMetricValue({ kind: g.kind, value: g.high, unit: g.unit });
  return `${subject(g.quotes)} ${name}, from ${low} to ${high}.`;
}

/**
 * SPEC-030 D3, S3: a short paragraph built from fixed templates and only the scores code read from the quoted sentences.
 * It states no direction, no effect and no comparison, and never combines kinds. Empty when nothing is quoted.
 */
export function answerSummary(f: AnswerFindings, papersListed: number): string {
  const q = f.quotes.length;
  if (q === 0) return "";
  const p = new Set(f.quotes.map((x) => x.pmid)).size;
  const parts = [`The model quoted ${q} ${plural(q, "sentence", "sentences")} from ${p} of the ${papersListed} ${plural(papersListed, "paper", "papers")} listed.`];
  if (f.groups.length === 0) {
    parts.push("None of the quoted sentences reports a score.");
    return parts.join(" ");
  }
  for (const g of f.groups) parts.push(groupSentence(g));
  const none = f.quotes.filter((x) => x.metrics.length === 0).length;
  if (none > 0) parts.push(`${subject(none)} no score.`);
  if (f.groups.length >= 2) parts.push("Each kind of score is reported separately, and none are combined.");
  return parts.join(" ");
}
