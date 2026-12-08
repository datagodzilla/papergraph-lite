import { evidenceItem } from "@/lib/answer/prompt";
import { ANSWER_PAPERS, MAX_ANSWER_SENTENCES, MAX_ANSWER_TOKENS, SENTENCES_PER_PAPER } from "@/lib/config";
import type { EvidenceSentence } from "@/lib/evidence/sentences";
import type { ArticleView } from "@/lib/graph";

/** The estimated size of one sentence as the model reads it: its JSON item, characters divided by 4. */
export function sentenceTokens(sentence: EvidenceSentence): number {
  return Math.ceil(JSON.stringify(evidenceItem(sentence)).length / 4);
}

/**
 * Pick the sentences the model may read (SPEC-001 §5): the first ANSWER_PAPERS papers by rank that are not
 * retracted, taken round-robin (every paper's first sentence, then every paper's second, and so on up to
 * SENTENCES_PER_PAPER). Stops at MAX_ANSWER_SENTENCES, or before a sentence that would push the estimated
 * tokens past MAX_ANSWER_TOKENS.
 */
export function selectEvidence(articles: ArticleView[]): EvidenceSentence[] {
  const papers = [...articles]
    .sort((a, b) => a.rank - b.rank)
    .filter((a) => !a.record.retracted)
    .slice(0, ANSWER_PAPERS);
  const picked: EvidenceSentence[] = [];
  let tokens = 0;
  for (let round = 0; round < SENTENCES_PER_PAPER; round++) {
    for (const paper of papers) {
      const sentence = paper.top[round];
      if (!sentence) continue;
      if (picked.length >= MAX_ANSWER_SENTENCES) return picked;
      const cost = sentenceTokens(sentence);
      if (tokens + cost > MAX_ANSWER_TOKENS) return picked;
      picked.push(sentence);
      tokens += cost;
    }
  }
  return picked;
}
