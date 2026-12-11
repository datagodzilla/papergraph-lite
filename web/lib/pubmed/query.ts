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
 * Words that frame a question but narrow a PubMed search badly (SPEC-024 D2). Used only for the query:
 * QUESTION_WORDS, askedWords and the answer checks don't use this list.
 */
export const FRAMING_WORDS: ReadonlySet<string> = new Set(
  (
    "existing discriminate calibrate calibration discrimination incident incidence externally external " +
    "validated validation built data associated association lower higher link between worsening risk risks " +
    "hazard ratio ratios hrs real world comparative cohorts cohort observational trials trial adults adult " +
    "hospitalized onset performance drop much sensitivity specificity accuracy detecting detect populations " +
    "population average s like have has been did they among"
  ).split(" "),
);

/** A balanced parenthesised span with no parentheses inside; removed innermost first, leaving a phrase split. */
const PAREN_SPAN = /\([^()]*\)/g;
/** A hyphen with a letter or digit on both sides joins the two words into one phrase. */
const JOINING_HYPHEN = /(?<=[\p{L}\p{N}])[-\u2010](?=[\p{L}\p{N}])/gu;
/** A word, or any single character that is neither a word character nor white space. */
const TOKEN = /[\p{L}\p{N}]+|[^\p{L}\p{N}\s]/gu;
const WORD = /^[\p{L}\p{N}]+$/u;

/**
 * Split a question into topic phrases (SPEC-024 D1): runs of words that no stop, question or framing word
 * and no punctuation breaks. A hyphen between letters or digits joins; parenthesised text is left out;
 * one-character phrases are dropped. Each phrase is cut to MAX_QUERY_TERMS words (plan ruling R1).
 */
export function queryPhrases(question: string): string[][] {
  let text = question.normalize("NFKC").toLowerCase();
  for (let prev = ""; prev !== text; ) {
    prev = text;
    text = text.replace(PAREN_SPAN, " , "); // a removed span still splits phrases, like the punctuation it was
  }
  text = text.replace(JOINING_HYPHEN, " ");
  const phrases: string[][] = [];
  let current: string[] = [];
  const close = () => {
    if (current.length > 0) phrases.push(current);
    current = [];
  };
  for (const token of text.match(TOKEN) ?? []) {
    const split =
      !WORD.test(token) || STOP_WORDS.has(token) || QUESTION_WORDS.has(token) || FRAMING_WORDS.has(token);
    if (split) close();
    else current.push(token);
  }
  close();
  return phrases.filter((p) => p.join("").length > 1).map((p) => p.slice(0, MAX_QUERY_TERMS));
}

/**
 * Turn a question into fixed PubMed search queries: no model chooses them.
 *
 * The first query holds the first MAX_QUERY_TERMS topic phrases in order (SPEC-024 D3). While more than one
 * phrase is left, each later query drops the last phrase; once one is left, it drops that phrase's last word
 * (plan ruling R1). The list has at most MAX_QUERY_TRIES distinct entries, never an empty query, and [] when
 * no phrase is left.
 */
export function buildQueries(question: string): string[] {
  let phrases = queryPhrases(question).slice(0, MAX_QUERY_TERMS);
  const queries: string[] = [];
  while (phrases.length > 0 && queries.length < MAX_QUERY_TRIES) {
    const query = phrases.flat().join(" ");
    if (!queries.includes(query)) queries.push(query);
    if (phrases.length > 1) phrases = phrases.slice(0, -1);
    else if (phrases[0].length > 1) phrases = [phrases[0].slice(0, -1)];
    else phrases = [];
  }
  return queries;
}
