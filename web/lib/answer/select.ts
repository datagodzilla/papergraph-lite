import { GROUNDING_IGNORED, stem } from "@/lib/answer/checks";
import { evidenceItem } from "@/lib/answer/prompt";
import { ANSWER_PAPERS, MAX_ANSWER_SENTENCES, MAX_ANSWER_TOKENS, SENTENCES_PER_PAPER } from "@/lib/config";
import type { EvidenceSentence } from "@/lib/evidence/sentences";
import type { ArticleView } from "@/lib/graph";
import { QUESTION_WORDS, tokenize } from "@/lib/pubmed/query";

/** Estimated prompt tokens for one sentence, as it appears in the prompt. */
export function sentenceTokens(sentence: EvidenceSentence): number {
  return Math.ceil(JSON.stringify(evidenceItem(sentence)).length / 4);
}

/** Section labels that mark background, judged by the label's first word (SPEC-024 D4). */
export const BACKGROUND_LABELS: ReadonlySet<string> = new Set(
  "background introduction purpose objective objectives aim aims context rationale".split(" "),
);

/** True when a section label's first word, in lower case, is a background label. Unlabelled is not background. */
export function isBackground(section: string | null): boolean {
  const first = section?.match(/\p{L}+/u)?.[0]?.toLowerCase();
  return first !== undefined && BACKGROUND_LABELS.has(first);
}

/** The question's content stems: no framing words, no ignored function words, no one-character tokens. */
function contentStems(question: string): Set<string> {
  return new Set(
    tokenize(question)
      .filter((w) => w.length > 1 && !QUESTION_WORDS.has(w) && !GROUNDING_IGNORED.has(w))
      .map(stem),
  );
}

/**
 * The sentences the model may cite (SPEC-018 D1). Cover pass: from every non-retracted result, repeatedly add
 * the sentence holding the most question content stems not yet covered (ties: better rank, then earlier
 * sentence), until no sentence adds one. Fill pass: today's round-robin of each paper's top sentences over the
 * first ANSWER_PAPERS papers (D2). Both passes keep the limits: SENTENCES_PER_PAPER per paper,
 * MAX_ANSWER_SENTENCES in all and MAX_ANSWER_TOKENS estimated. Sentences are listed in the order chosen.
 * Neither pass takes a background sentence (SPEC-024 D4): the cover pass leaves them out of its candidates and
 * the fill pass skips them, moving on to the next paper.
 */
export function selectEvidence(articles: ArticleView[], question = ""): EvidenceSentence[] {
  const results = [...articles].sort((a, b) => a.rank - b.rank).filter((a) => !a.record.retracted);
  const picked: EvidenceSentence[] = [];
  const chosen = new Set<string>();
  const perPaper = new Map<string, number>();
  let tokens = 0;

  const fits = (s: EvidenceSentence): boolean =>
    picked.length < MAX_ANSWER_SENTENCES &&
    (perPaper.get(s.pmid) ?? 0) < SENTENCES_PER_PAPER &&
    tokens + sentenceTokens(s) <= MAX_ANSWER_TOKENS;
  const take = (s: EvidenceSentence): void => {
    picked.push(s);
    chosen.add(s.id);
    perPaper.set(s.pmid, (perPaper.get(s.pmid) ?? 0) + 1);
    tokens += sentenceTokens(s);
  };

  // Cover pass.
  const uncovered = contentStems(question);
  const candidates = results.flatMap((paper) =>
    // A test double may carry only `top`; real views always carry every sentence.
    (paper.sentences ?? [])
      .filter((s) => !isBackground(s.section))
      .map((s) => ({ s, stems: new Set(tokenize(s.text).map(stem)) })),
  );
  while (uncovered.size > 0 && picked.length < MAX_ANSWER_SENTENCES) {
    let best: { s: EvidenceSentence; stems: Set<string> } | undefined;
    let bestGain = 0;
    for (const c of candidates) {
      if (chosen.has(c.s.id) || !fits(c.s)) continue;
      let gain = 0;
      for (const t of c.stems) if (uncovered.has(t)) gain += 1;
      if (gain > bestGain) {
        best = c;
        bestGain = gain;
      }
    }
    if (!best) break;
    take(best.s);
    for (const t of best.stems) uncovered.delete(t);
  }

  // Fill pass: the round-robin of top sentences, as before SPEC-018.
  const papers = results.slice(0, ANSWER_PAPERS);
  for (let round = 0; round < SENTENCES_PER_PAPER; round++) {
    for (const paper of papers) {
      const sentence = paper.top[round];
      if (!sentence || chosen.has(sentence.id) || isBackground(sentence.section)) continue;
      if (picked.length >= MAX_ANSWER_SENTENCES) return picked;
      if ((perPaper.get(sentence.pmid) ?? 0) >= SENTENCES_PER_PAPER) continue;
      // As before SPEC-018, the fill stops at the first sentence over the token cap; the cover pass skips instead.
      if (tokens + sentenceTokens(sentence) > MAX_ANSWER_TOKENS) return picked;
      take(sentence);
    }
  }
  return picked;
}
