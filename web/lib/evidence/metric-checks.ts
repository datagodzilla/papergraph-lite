import type { Candidate } from "@/lib/evidence/candidates";
import type { MetricKind } from "@/lib/evidence/metric-features";

/** SPEC-031 D3: why a label was dropped. `follow_up_no_unit` is a follow_up on a number with no duration word. */
export type DropReason = "unknown_id" | "contradicted" | "auc_range" | "ratio_range" | "n_not_whole" | "follow_up_no_unit";

const RATIOS: readonly MetricKind[] = ["or", "hr", "rr"];

/** The per-kind check (SPEC-031 D3, shared with SPEC-033 D4), or null when the candidate passes. */
export function kindCheck(kind: MetricKind, c: Candidate): DropReason | null {
  if (kind === "auc") return c.value < 0 || c.value > 1 ? "auc_range" : null;
  if (RATIOS.includes(kind)) {
    if (c.value <= 0) return "ratio_range";
    if (c.interval && (c.value < c.interval[0] || c.value > c.interval[1])) return "ratio_range";
    return null;
  }
  if (kind === "n") {
    return c.interval !== null || c.hasDecimal || !Number.isInteger(c.value) || c.value < 1 ? "n_not_whole" : null;
  }
  return c.duration === null ? "follow_up_no_unit" : null;
}
