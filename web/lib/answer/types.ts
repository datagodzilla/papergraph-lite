import type { EvidenceSentence } from "@/lib/evidence/sentences";

/** One statement of a draft answer and the sentence IDs it cites. */
export interface Claim {
  text: string;
  sentenceIds: string[];
}

/**
 * The retired abstractive reply: claims the model wrote. Only `checkAnswer` and the checks SPEC-023 D7 keeps until
 * the M2 sign-off read it; the answer path no longer does.
 */
export interface ClaimDraft {
  status: "answered" | "not_enough_evidence";
  claims: Claim[];
}

/** What the model returns (SPEC-023 D1): the sentence IDs it picks, most direct first, or that the evidence is not enough. */
export interface Draft {
  status: "answered" | "not_enough_evidence";
  sentenceIds: string[];
}

export type CheckName = "citation" | "grounding" | "number" | "output" | "relevance";

/** The checks on the answer path since SPEC-023: citation and relevance per pick, then the output guard per quote. */
export type AnswerCheck = "citation" | "relevance" | "output";

/** A claim whose citations were all found in this search; each citation is the full sentence. Since SPEC-023 a shown claim is one quoted sentence. */
export interface VerifiedClaim {
  text: string;
  citations: EvidenceSentence[];
}

/** The result of every answer check: the verified claims, or the first check that failed and why. */
export type Checked = { ok: true; claims: VerifiedClaim[] } | { ok: false; failed: CheckName; problems: string[] };

/** One message sent to the answer model. */
export interface ChatMessage {
  role: "system" | "user";
  content: string;
}
