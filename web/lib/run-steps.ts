import type { SearchOutcome } from "@/lib/graph";

/**
 * Turns a finished search into diagnostics steps: one per node that ran, with the check result as a fixed
 * code word. The scope check runs inside input_guard, so its result is folded into input_guard's code
 * (`pass`, `phi`, `empty` or `scope`). On a stop or a failure, the last node that ran gets the reason:
 * `no_topic` on build_query, or `pubmed_unavailable` on search or fetch. Nothing here reads any text.
 */
export function stepsFor(outcome: SearchOutcome): { name: string; ms: number; code: string }[] {
  const last = outcome.timings.length - 1;
  const failure =
    outcome.status === "stopped" ? outcome.reason : outcome.status === "error" ? outcome.code : undefined;
  return outcome.timings.map((t, i) => ({
    name: t.name,
    ms: t.ms,
    code: failure !== undefined && i === last ? failure : t.name === "input_guard" ? "pass" : "ok",
  }));
}
