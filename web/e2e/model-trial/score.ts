import { checkPicks } from "@/lib/answer/checks";
import { checkOutput } from "@/lib/guards/output";
import { parseDraft } from "@/lib/answer/prompt";
import type { CheckName } from "@/lib/answer/types";
import type { EvidenceSentence } from "@/lib/evidence/sentences";

export interface ScoredReply {
  /** parseDraft returned a draft (the reply is exactly the JSON shape asked for). */
  readable: boolean;
  /** An answerable question passes every check; an unanswerable one passes when the model declines. */
  passed: boolean;
  /** The first check that failed, "unreadable", or "answered_anyway" when a declined question got claims; null when passed. */
  failed: CheckName | "unreadable" | "answered_anyway" | `generate_error:${string}` | null;
}

/** Score one model reply. Holds no text, only flags, so the trial's results file carries none. */
export function scoreReply(
  question: string,
  expect: "answered" | "not_enough_evidence",
  reply: string,
  evidence: EvidenceSentence[],
): ScoredReply {
  const draft = parseDraft(reply);
  if (!draft) return { readable: false, passed: false, failed: "unreadable" };
  if (expect === "not_enough_evidence") {
    const declined = draft.status === "not_enough_evidence";
    return { readable: true, passed: declined, failed: declined ? null : "answered_anyway" };
  }
  // SPEC-023: the picks pass when at least one survives citation, relevance (sentence only: the trial has no titles)
  // and the output guard.
  const checked = checkPicks(question, draft.sentenceIds, evidence, new Map());
  if (checked.failed) return { readable: true, passed: false, failed: checked.failed };
  const safe = checked.kept.filter((s) => checkOutput(s.text).ok);
  return safe.length > 0 ? { readable: true, passed: true, failed: null } : { readable: true, passed: false, failed: "output" };
}
