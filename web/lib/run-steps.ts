import type { AnswerOutcome, SearchOutcome } from "@/lib/graph";

type Step = { name: string; ms: number; code: string };

/** Nodes that start a new attempt when they are followed by `generate`: the attempt before it was retried. */
const ATTEMPT_NODES = new Set(["generate", "verify", "output_guard"]);

/**
 * Turns a finished search or answer into diagnostics steps: one per node that ran, with the result as a fixed
 * code word. The scope check runs inside input_guard, so its result is folded into input_guard's code
 * (`pass`, `phi`, `empty` or `scope`). On a stop or a failure, the last node that ran gets the reason:
 * `no_topic` on build_query, or `pubmed_unavailable` on search or fetch. For an answer, the last node gets
 * `not_enough_evidence`, the failed check name, or the model error code; an attempt that was retried shows
 * `retry`. Nothing here reads any text.
 */
export function stepsFor(outcome: SearchOutcome | AnswerOutcome): Step[] {
  const last = outcome.timings.length - 1;
  const { timings } = outcome;
  switch (outcome.status) {
    case "answered":
      return timings.map((t, i) => ({
        name: t.name,
        ms: t.ms,
        code: ATTEMPT_NODES.has(t.name) && timings[i + 1]?.name === "generate" ? "retry" : "ok",
      }));
    case "not_enough_evidence":
    case "held_back":
    case "model_error": {
      const reason =
        outcome.status === "held_back" ? outcome.check : outcome.status === "model_error" ? outcome.code : outcome.status;
      return timings.map((t, i) => ({
        name: t.name,
        ms: t.ms,
        code: i === last ? reason : ATTEMPT_NODES.has(t.name) && timings[i + 1]?.name === "generate" ? "retry" : "ok",
      }));
    }
    default: {
      const failure =
        outcome.status === "stopped" ? outcome.reason : outcome.status === "error" ? outcome.code : undefined;
      return timings.map((t, i) => ({
        name: t.name,
        ms: t.ms,
        code: failure !== undefined && i === last ? failure : t.name === "input_guard" ? "pass" : "ok",
      }));
    }
  }
}
