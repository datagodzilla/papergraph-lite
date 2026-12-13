import { NAMES, formatMetricValue, metricLabel } from "@/components/results/metric-text";
import type { FindingGroup } from "@/lib/answer/findings";
import { SUMMARY_LABEL } from "@/lib/answer/summary";
import type { Metric } from "@/lib/evidence/metrics";

/** SPEC-030 D4: the chip text for a quote with no score. */
const NO_SCORE = "No score in this sentence";
/** SPEC-030 D4: the note under the score table. */
const TABLE_NOTE =
  "Counts and ranges only, from the quoted sentences. Scores of different kinds or papers are never combined, and no direction or effect is stated.";

/** SPEC-030 D3: the code-written summary under its fixed label. */
export function FindingsSummary({ summary }: { summary: string }) {
  if (!summary) return null;
  return (
    <div className="flex flex-col gap-1" data-testid="answer-summary">
      <p className="text-xs font-medium">{SUMMARY_LABEL}</p>
      <p>{summary}</p>
    </div>
  );
}

/** SPEC-030 D4: one grey chip per score in a quote, or one chip saying it has none. */
export function ScoreChips({ metrics }: { metrics: Metric[] }) {
  const chip = "rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground";
  return (
    <span className="mt-1 flex flex-wrap gap-1" data-testid="score-chips">
      {metrics.length === 0 ? (
        <span className={chip}>{NO_SCORE}</span>
      ) : (
        metrics.map((m, i) => (
          <span key={i} className={chip}>
            {metricLabel(m)}
          </span>
        ))
      )}
    </span>
  );
}

function rangeText(g: FindingGroup): string {
  if (g.low === g.high) return formatMetricValue({ kind: g.kind, value: g.low, unit: g.unit });
  // The unit of a follow-up range is written once, after the high end (as in the summary).
  const low = formatMetricValue({ kind: g.kind, value: g.low, unit: null });
  return `${low} to ${formatMetricValue({ kind: g.kind, value: g.high, unit: g.unit })}`;
}

/** SPEC-030 D4: counts and ranges per kind, never combined across kinds. */
export function ScoreTable({ groups }: { groups: FindingGroup[] }) {
  if (groups.length === 0) return null;
  return (
    <div className="flex flex-col gap-1">
      <table className="w-full text-left text-xs">
        <caption className="sr-only">Scores in the quoted sentences</caption>
        <thead>
          <tr>
            <th scope="col" className="pr-2 font-medium">Score</th>
            <th scope="col" className="pr-2 font-medium">Quotes reporting it</th>
            <th scope="col" className="font-medium">Range</th>
          </tr>
        </thead>
        <tbody>
          {groups.map((g) => (
            <tr key={`${g.kind}|${g.unit ?? ""}`}>
              <td className="pr-2">{g.unit ? `${NAMES[g.kind]} (${g.unit})` : NAMES[g.kind]}</td>
              <td className="pr-2">{g.quotes}</td>
              <td>{rangeText(g)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="text-xs text-muted-foreground">{TABLE_NOTE}</p>
    </div>
  );
}
