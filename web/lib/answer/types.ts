import type { EvidenceSentence } from "@/lib/evidence/sentences";

/** One statement of a draft answer and the sentence IDs it cites. */
export interface Claim {
  text: string;
  sentenceIds: string[];
}

/** What the model returns: an answer made of claims, or a statement that the evidence is not enough. */
export interface Draft {
  status: "answered" | "not_enough_evidence";
  claims: Claim[];
}

export type CheckName = "citation" | "grounding" | "number" | "output";

/** A claim whose citations were all found in this search; each citation is the full sentence. */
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
