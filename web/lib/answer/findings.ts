import type { VerifiedClaim } from "@/lib/answer/types";
import { extractMetrics, type Metric } from "@/lib/evidence/metrics";

/** SPEC-030 D1: the scores read from one quoted sentence, which may have none. */
export interface QuoteFindings {
  sentenceId: string;
  pmid: string;
  metrics: Metric[];
}

/** SPEC-030 S3: one kind (and unit, for follow-up) across the quotes: how many quotes carry it and the range of point values. */
export interface FindingGroup {
  kind: Metric["kind"];
  unit: Metric["unit"];
  quotes: number;
  low: number;
  high: number;
}

export interface AnswerFindings {
  quotes: QuoteFindings[];
  groups: FindingGroup[];
}

/** SPEC-030 S3: the order groups are listed in. */
export const KIND_ORDER: Metric["kind"][] = ["auc", "hr", "or", "rr", "n", "follow_up"];
const UNIT_ORDER: Metric["unit"][] = ["days", "months", "years"];

/**
 * SPEC-030 D1, D2: read scores from each quoted sentence on its own (no carry across sentences, AC1), then group them.
 * A quote counts once per group; low and high are point values only, never interval bounds, and nothing is summed or
 * converted (AC2, S3).
 */
export function answerFindings(claims: VerifiedClaim[]): AnswerFindings {
  const quotes: QuoteFindings[] = claims.map((c) => {
    const s = c.citations[0];
    return { sentenceId: s.id, pmid: s.pmid, metrics: extractMetrics([s]) };
  });
  const byKey = new Map<string, { kind: Metric["kind"]; unit: Metric["unit"]; ids: Set<string>; values: number[] }>();
  for (const q of quotes) {
    for (const m of q.metrics) {
      const unit = m.kind === "follow_up" ? m.unit : null;
      const key = `${m.kind}|${unit ?? ""}`;
      const g = byKey.get(key) ?? { kind: m.kind, unit, ids: new Set<string>(), values: [] };
      g.ids.add(q.sentenceId);
      g.values.push(m.value);
      byKey.set(key, g);
    }
  }
  const groups: FindingGroup[] = [...byKey.values()]
    .map((g) => ({ kind: g.kind, unit: g.unit, quotes: g.ids.size, low: Math.min(...g.values), high: Math.max(...g.values) }))
    .sort((a, b) => KIND_ORDER.indexOf(a.kind) - KIND_ORDER.indexOf(b.kind) || UNIT_ORDER.indexOf(a.unit) - UNIT_ORDER.indexOf(b.unit));
  return { quotes, groups };
}
