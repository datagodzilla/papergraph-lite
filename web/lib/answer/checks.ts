import type { EvidenceSentence } from "@/lib/evidence/sentences";
import { checkOutput } from "@/lib/guards/output";
import { QUESTION_WORDS, tokenize } from "@/lib/pubmed/query";
import type { Checked, Claim, ClaimDraft, VerifiedClaim } from "./types";

const PMID_IN_TEXT = /\bPMID\s*:?\s*(\d{1,8})\b/gi;

/** Every cited ID must be in this search, and a PMID named in the text must be one of the cited PMIDs. */
export function checkCitations(
  claims: Claim[],
  evidence: EvidenceSentence[],
): { verified: VerifiedClaim[]; problems: string[] } {
  const byId = new Map(evidence.map((s) => [s.id, s]));
  const verified: VerifiedClaim[] = [];
  const problems: string[] = [];
  claims.forEach((claim, i) => {
    const n = i + 1;
    if (claim.sentenceIds.length === 0) {
      problems.push(`claim ${n} cites no sentence`);
      return;
    }
    const unknown = claim.sentenceIds.filter((id) => !byId.has(id));
    if (unknown.length > 0) {
      problems.push(`claim ${n} cites sentence(s) not found in this search: ${unknown.join(", ")}`);
      return;
    }
    const cited = [...new Set(claim.sentenceIds)].map((id) => byId.get(id) as EvidenceSentence);
    const pmids = new Set(cited.map((s) => s.pmid));
    const named = [...claim.text.matchAll(PMID_IN_TEXT)].map((m) => m[1]).filter((p) => !pmids.has(p));
    if (named.length > 0) {
      problems.push(`claim ${n} names PMID(s) it does not cite: ${named.join(", ")}`);
      return;
    }
    verified.push({ text: claim.text, citations: cited });
  });
  return { verified, problems };
}

const SUFFIXES = ["ing", "ed", "es", "s"];

/** The light suffix rule: "matched", "matching" and "match" all become "match". Evidence selection shares it. */
export function stem(word: string): string {
  let w = word;
  for (const suffix of SUFFIXES) {
    if (w.endsWith(suffix) && w.length - suffix.length >= 3) {
      w = w.slice(0, -suffix.length);
      break;
    }
  }
  return w.endsWith("e") && w.length > 3 ? w.slice(0, -1) : w;
}

/**
 * Function words that carry no topic (SPEC-017 D1(b), SPEC-018 D3). Grounding does not count them as asked, and
 * evidence selection never lets them drive a cover pick. Defined once, here.
 */
export const GROUNDING_IGNORED: ReadonlySet<string> = new Set(
  (
    "have has had having been being am will would shall should may might must here their them they it its " +
    "we our you your i me my he she his her much many some each every all both either neither other such " +
    "than then also very just between among about into via like"
  ).split(" "),
);

/** Framing words that still say which way an effect goes, so grounding keeps checking them (SPEC-017 D1(a)). */
export const DIRECTION_WORDS: ReadonlySet<string> = new Set("reduce reduces improve improves better best good".split(" "));

/**
 * The question words grounding checks (SPEC-017 D1, released by RELEASE-SPEC-017-D1-20261210): every token except
 * framing words (`QUESTION_WORDS` other than `DIRECTION_WORDS`), `GROUNDING_IGNORED` and one-character tokens.
 */
export function askedWords(question: string): string[] {
  return tokenize(question).filter(
    (w) => w.length > 1 && !GROUNDING_IGNORED.has(w) && (!QUESTION_WORDS.has(w) || DIRECTION_WORDS.has(w)),
  );
}

/**
 * For each claim that fails grounding: its number and the question words (lower case, as tokenized) it uses that
 * none of its cited sentences contain by stem (SPEC-017 D3 records these words in the answer eval). Only the asked
 * words count (SPEC-017 D1). The cited sentences are the only evidence: SPEC-022's paper-level rule was reverted
 * (REVERT-SPEC-022-D2-20261210, ISSUE-019 row 29).
 */
export function groundingGaps(question: string, claims: VerifiedClaim[]): { claim: number; words: string[] }[] {
  const asked = new Set(askedWords(question).map(stem));
  const gaps: { claim: number; words: string[] }[] = [];
  claims.forEach((claim, i) => {
    const evidence = new Set(claim.citations.flatMap((c) => tokenize(c.text).map(stem)));
    const words = new Map<string, string>();
    for (const t of tokenize(claim.text)) if (asked.has(stem(t))) words.set(stem(t), t);
    const missing = [...words].filter(([s]) => !evidence.has(s)).map(([, w]) => w);
    if (missing.length > 0) gaps.push({ claim: i + 1, words: missing });
  });
  return gaps;
}

/** The problem line for one grounding gap, sent back to the model on a retry. */
export function groundingProblem(gap: { claim: number; words: string[] }): string {
  return `claim ${gap.claim} says '${gap.words.join("', '")}' but its cited sentence does not`;
}

/** SPEC-020 D2: the most evidence IDs a grounding retry names for one missing word. */
export const RETRY_IDS_PER_WORD = 3;

/**
 * The grounding problem line sent back on a retry (SPEC-020 D1): the same opening as `groundingProblem`, then, for
 * each missing word, the evidence sentences (in evidence order, at most RETRY_IDS_PER_WORD) that contain it by the
 * grounding check's own stem rule, or a note that none does. IDs come only from `evidence`.
 */
export function groundingRetryLine(gap: { claim: number; words: string[] }, evidence: EvidenceSentence[]): string {
  const stemsOf = evidence.map((s) => ({ id: s.id, stems: new Set(tokenize(s.text).map(stem)) }));
  const where = gap.words.map((w) => {
    const ids = stemsOf.filter((s) => s.stems.has(stem(w))).slice(0, RETRY_IDS_PER_WORD).map((s) => s.id);
    return ids.length > 0 ? `'${w}' is in ${ids.join(", ")}` : `'${w}' is in none of the sentences above, so leave it out`;
  });
  return `${groundingProblem(gap)}; ${where.join("; ")}`;
}

/** Every question word a claim uses must appear (by stem) in at least one sentence it cites. */
export function checkGrounding(question: string, claims: VerifiedClaim[]): string[] {
  return groundingGaps(question, claims).map(groundingProblem);
}

interface Num {
  value: number;
  /** ASCII form for messages. */
  shown: string;
}

const MINUS = "-\u2212\u2012\u2013\u2014";
// A number: an optional minus (not directly after a letter or digit, where a dash is a hyphen or a range),
// then digits (grouped by a space or comma in threes, or plain) with an optional decimal part, or a
// leading-dot decimal such as .03.
const NUMBER = new RegExp(
  `(?:(?<![\\p{L}\\p{N}])([${MINUS}]))?(?<![\\p{L}\\p{N}.\\u00b7])` +
    `(?:(\\p{Nd}{1,3}(?:[ ,]\\p{Nd}{3}(?!\\p{Nd}))+|\\p{Nd}+)(?:[.\\u00b7](\\p{Nd}+))?|[.\\u00b7](\\p{Nd}+))`,
  "gu",
);

function digits(s: string): string {
  return s.replace(/[ ,]/g, "");
}

function dropExact(text: string, value: string): string {
  const escaped = value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return text.replace(new RegExp(`(?<!\\d)${escaped}(?!\\d)`, "g"), " ");
}

/** Numbers in a text, ignoring cited PMIDs and sentence IDs. A dash directly before a number is a minus unless a digit comes directly before the dash (a range). */
function extractNumbers(text: string, ignore: string[]): Num[] {
  let t = text.normalize("NFKC").replace(/\bPMID\s*:?\s*\d+\b/gi, " ");
  for (const id of [...new Set(ignore)].sort((a, b) => b.length - a.length)) t = dropExact(t, id);
  const out: Num[] = [];
  for (const m of t.matchAll(NUMBER)) {
    // A dash right after a percent is a range dash only when the number also ends in a percent: 50%–60%.
    const start = m.index ?? 0;
    const percentRange = /%\s?$/.test(t.slice(0, start)) && /^\s?%/.test(t.slice(start + m[0].length));
    const negative = m[1] !== undefined && !percentRange;
    const body = m[4] !== undefined ? `0.${digits(m[4])}` : digits(m[2]) + (m[3] !== undefined ? `.${digits(m[3])}` : "");
    out.push({ value: (negative ? -1 : 1) * Number(body), shown: `${negative ? "-" : ""}${body}` });
  }
  return out;
}

/**
 * Every number in a claim must appear, with the same sign and value, in a sentence the claim cites. Claims whose
 * 1-based number is in `skip` (dropped by grounding, SPEC-021) are not checked; the rest keep their place in `claims`.
 */
export function checkNumbers(claims: VerifiedClaim[], skip: ReadonlySet<number> = new Set()): string[] {
  const problems: string[] = [];
  claims.forEach((claim, i) => {
    if (skip.has(i + 1)) return;
    const allowed = claim.citations.flatMap((c) => extractNumbers(c.text, []));
    const seen = new Set<string>();
    for (const n of extractNumbers(claim.text, claim.citations.flatMap((c) => [c.id, c.pmid]))) {
      if (allowed.some((a) => Math.abs(a.value - n.value) < 1e-9) || seen.has(n.shown)) continue;
      seen.add(n.shown);
      problems.push(`claim ${i + 1} has a number not in its cited sentences: ${n.shown}`);
    }
  });
  return problems;
}

/** Run the checks in order, stopping at the first that fails: citation, grounding, number, output. */
export function checkAnswer(question: string, draft: ClaimDraft, evidence: EvidenceSentence[]): Checked {
  if (draft.status !== "answered" || draft.claims.length === 0) {
    return { ok: false, failed: "citation", problems: ["no claims"] };
  }
  const { verified, problems } = checkCitations(draft.claims, evidence);
  if (problems.length > 0) return { ok: false, failed: "citation", problems };
  const grounding = checkGrounding(question, verified);
  if (grounding.length > 0) return { ok: false, failed: "grounding", problems: grounding };
  const numbers = checkNumbers(verified);
  if (numbers.length > 0) return { ok: false, failed: "number", problems: numbers };
  const output = checkOutput(verified.map((c) => c.text).join("\n"));
  if (!output.ok) return { ok: false, failed: "output", problems: output.reasons };
  return { ok: true, claims: verified };
}

/** The form of a sentence ID the site makes (`<pmid>:<n>`); anything else the model wrote is never echoed. */
const SENTENCE_ID_FORM = /^\d{1,8}:\d{1,3}$/;

/** The result of checking the model's picks (SPEC-023 D4, D5). `failed` is set only when no pick is left. */
export interface PickCheck {
  /** The picked sentences that passed, in pick order, each once. */
  kept: EvidenceSentence[];
  /** One line per pick that is not a sentence of this evidence; pick numbers count the reply's list from 1. */
  citationProblems: string[];
  /** One line per pick dropped because neither it nor its paper's title holds an asked word. */
  relevanceProblems: string[];
  failed: "citation" | "relevance" | null;
}

/**
 * Check the sentence IDs the model picked (SPEC-023 D4, D5), in order, each ID once:
 * - citation: an ID that is not in `evidence` is dropped and named;
 * - relevance: a sentence is kept only if it, or its paper's title (`titles`, by PMID), holds one of the question's
 *   asked words by the stem rule. Max chose title-or-sentence (SPEC-023 question 1): the title is shown beside the
 *   quote, so a results sentence that doesn't repeat its subject still reads in context. A question with no asked
 *   words can't be judged, so every found pick is kept.
 * The shown text is the evidence sentence itself; nothing the model wrote is kept (D2).
 */
export function checkPicks(
  question: string,
  ids: string[],
  evidence: EvidenceSentence[],
  titles: ReadonlyMap<string, string>,
): PickCheck {
  if (ids.length === 0) return { kept: [], citationProblems: ["no sentences picked"], relevanceProblems: [], failed: "citation" };
  const byId = new Map(evidence.map((s) => [s.id, s]));
  const seen = new Set<string>();
  const found: { n: number; sentence: EvidenceSentence }[] = [];
  const citationProblems: string[] = [];
  ids.forEach((id, i) => {
    if (seen.has(id)) return;
    seen.add(id);
    const sentence = byId.get(id);
    if (sentence) found.push({ n: i + 1, sentence });
    // An unknown ID is model text: echo it only in the sentence-ID form, so no prose reaches the eval record (D10).
    else citationProblems.push(`pick ${i + 1} is not a sentence in this search${SENTENCE_ID_FORM.test(id) ? `: ${id}` : ""}`);
  });
  if (found.length === 0) return { kept: [], citationProblems, relevanceProblems: [], failed: "citation" };

  const asked = new Set(askedWords(question).map(stem));
  const kept: EvidenceSentence[] = [];
  const relevanceProblems: string[] = [];
  for (const { n, sentence } of found) {
    const words = [...tokenize(sentence.text), ...tokenize(titles.get(sentence.pmid) ?? "")].map(stem);
    if (asked.size === 0 || words.some((w) => asked.has(w))) kept.push(sentence);
    else relevanceProblems.push(`pick ${n} does not mention the question's topic`);
  }
  return { kept, citationProblems, relevanceProblems, failed: kept.length === 0 ? "relevance" : null };
}
