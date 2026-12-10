import type { AnswerOutcome } from "@/lib/graph";

/** One question's eval record (SPEC-001 R24): ids, the model's own claim text and scores. Never an abstract or an evidence sentence. */
export interface EvalPayload {
  questionId: string;
  question: string;
  pmids: string[];
  /** `answered`, `not_enough_evidence`, `held_back:<check>` or `model_error:<code>`. */
  status: string;
  claims: { text: string; sentenceIds: string[] }[];
  /**
   * `answered`: an answer was shown, so it passed the in-browser checks (citation, grounding, number, safety) by construction.
   * `citesOwnResults`: re-checked here from the ids alone: there are claims, every claim cites, and every cited id is
   * `<pmid>:<n>` with a PMID that is in this question's results. The other checks are not re-run.
   */
  scores: { citesOwnResults: boolean; answered: boolean };
}

/** The sentence-id format the site makes (lib/evidence/sentences.ts): `${pmid}:${n}`, n counting from 1. */
const SENTENCE_ID = /^(\d+):([1-9]\d*)$/;

/** True when there is at least one claim, every claim cites something, and every cited id is well formed and belongs to one of `pmids`. */
export function citesOwnResults(claims: { sentenceIds: string[] }[], pmids: string[]): boolean {
  if (claims.length === 0) return false;
  const known = new Set(pmids);
  return claims.every((c) => c.sentenceIds.length > 0 && c.sentenceIds.every((id) => {
    const m = SENTENCE_ID.exec(id);
    return m !== null && known.has(m[1]!);
  }));
}

function statusOf(outcome: AnswerOutcome): string {
  if (outcome.status === "held_back") return `held_back:${outcome.check}`;
  if (outcome.status === "model_error") return `model_error:${outcome.code}`;
  return outcome.status;
}

/**
 * Build the record sent to the eval service for one question. Each citation is reduced to its sentence id, so the
 * sentence text (which is abstract text) cannot leave the machine. A claim's own text is the model's sentence.
 * `scores.answered` is true when an answer was shown; `scores.citesOwnResults` is the check that can be re-run from ids.
 */
export function buildEvalPayload(run: { questionId: string; question: string; pmids: string[]; outcome: AnswerOutcome }): EvalPayload {
  const { outcome } = run;
  const answered = outcome.status === "answered";
  const claims = outcome.status === "answered" ? outcome.claims.map((c) => ({ text: c.text, sentenceIds: c.citations.map((s) => s.id) })) : [];
  return {
    questionId: run.questionId,
    question: run.question,
    pmids: [...run.pmids],
    status: statusOf(outcome),
    claims,
    scores: { citesOwnResults: answered && citesOwnResults(claims, run.pmids), answered },
  };
}
