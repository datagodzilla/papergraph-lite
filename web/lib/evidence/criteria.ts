import type { EvidenceSentence } from "@/lib/evidence/sentences";

const CRITERIA_WORD = /\b(?:included|excluded|eligible|inclusion criteria|exclusion criteria)\b/i;
/** Words for a group of people or stays. One source, also used by the sample-size rule in metrics.ts. */
export const GROUP_WORDS = [
  "patients",
  "participants",
  "adults",
  "individuals",
  "subjects",
  "admissions",
  "hospitalizations",
] as const;
const GROUP_WORD = new RegExp(`\\b(?:${GROUP_WORDS.join("|")})\\b`, "i");

/** Sentences that state who was included or excluded: a criteria word and a group word together. */
export function criteriaSentences(sentences: EvidenceSentence[]): EvidenceSentence[] {
  return sentences.filter((s) => CRITERIA_WORD.test(s.text) && GROUP_WORD.test(s.text));
}
