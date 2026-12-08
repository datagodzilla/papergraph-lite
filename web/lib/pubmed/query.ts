import { MAX_QUERY_TERMS, MAX_QUERY_TRIES } from "@/lib/config";

/** PaperGraph's stop words, copied unchanged from retrieval/hybrid.py. */
export const STOP_WORDS: ReadonlySet<string> = new Set(
  (
    "a an and are as at be by do does for from how in is of on or that the these this to used using " +
    "was were what which with paper papers use"
  ).split(" "),
);

/** Words that frame a question but are poor PubMed search terms (SPEC-001 R1). */
export const QUESTION_WORDS: ReadonlySet<string> = new Set(
  (
    "well compare compared comparing versus vs predict predicts predicting patient patients people " +
    "model models reduce reduces improve improves affect affects effect effects study studies evidence " +
    "best good better there any can could show shows reported report"
  ).split(" "),
);

/** Lower-case words of a text (NFKC, letters and digits), without STOP_WORDS. Used for queries and answer checks. */
export function tokenize(text: string): string[] {
  const words = text.normalize("NFKC").toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];
  return words.filter((w) => !STOP_WORDS.has(w));
}

/**
 * Turn a question into fixed PubMed search queries: no model chooses them.
 *
 * The first query holds the first MAX_QUERY_TERMS kept terms in order (SPEC-007). Each later query drops one
 * more term from the end.
 * The list has at most MAX_QUERY_TRIES entries, never an empty query, and [] when no term is left.
 */
export function buildQueries(question: string): string[] {
  const terms = tokenize(question).filter((w) => !QUESTION_WORDS.has(w)).slice(0, MAX_QUERY_TERMS);
  const queries: string[] = [];
  for (let n = terms.length; n >= 1 && queries.length < MAX_QUERY_TRIES; n--) {
    queries.push(terms.slice(0, n).join(" "));
  }
  return queries;
}
