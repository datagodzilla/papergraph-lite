import type { PubmedRecord } from "@/lib/types";

/** One abstract sentence with a stable ID: `${pmid}:${n}`, n counting from 1 across the record. */
export interface EvidenceSentence {
  id: string;
  pmid: string;
  /** The label of the abstract part the sentence came from, or null for an unlabelled part. */
  section: string | null;
  /** Plain text, copied exactly from the abstract part. */
  text: string;
}

/** A full stop after one of these does not end a sentence. Kept short on purpose. */
const ABBREVIATION_BEFORE_STOP = /(?:^|[^\p{L}])(?:vs|e\.g|i\.e|et al|fig|dr|approx)$/iu;

/**
 * A terminator, an optional reference number ("nerve.1", "adults.2,3", "link.4-6"), an optional closing quote or
 * bracket, then whitespace. A decimal such as 0.71 has no whitespace after the stop; one such as "3.2 Points" is
 * caught below because a digit comes before its stop (ISSUE-021).
 */
const BOUNDARY = /[.!?]+(\d{1,3}(?:[,–-]\d{1,3})*)?["')\]]*(?=\s)/g;

function splitText(text: string): string[] {
  const out: string[] = [];
  let start = 0;
  for (const m of text.matchAll(BOUNDARY)) {
    const end = m.index + m[0].length;
    if (end <= start) continue;
    const singleStop = m[0] === "." || m[0] === `.${m[1]}`; // "vs." or "Fig.2", not "?" or "...", nor ".)"
    if (singleStop && ABBREVIATION_BEFORE_STOP.test(text.slice(start, m.index))) continue;
    const next = text.slice(end).match(/\S/);
    if (m[1] !== undefined) {
      // A reference number counts only after a word or bracket, and only when a capital starts the next sentence.
      if (!/[\p{L})\]"']/u.test(text[m.index - 1] ?? "") || !next || !/\p{Lu}/u.test(next[0])) continue;
    }
    if (next && /\p{Ll}/u.test(next[0])) continue; // a lower-case word follows: not a sentence start
    const piece = text.slice(start, end).trim();
    if (piece) out.push(piece);
    start = end;
  }
  const rest = text.slice(start).trim();
  if (rest) out.push(rest);
  return out;
}

/** Split a record's abstract into evidence sentences with IDs counting from 1 in abstract-part order. */
export function splitSentences(record: PubmedRecord): EvidenceSentence[] {
  const out: EvidenceSentence[] = [];
  for (const part of record.abstract) {
    for (const text of splitText(part.text)) {
      out.push({ id: `${record.pmid}:${out.length + 1}`, pmid: record.pmid, section: part.label, text });
    }
  }
  return out;
}
