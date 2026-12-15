import { readInterval } from "@/lib/evidence/metrics";
import type { EvidenceSentence } from "@/lib/evidence/sentences";

export interface Candidate {
  /** `${sentenceId}#${k}`, k counting from 1 in text order. */
  id: string;
  sentenceId: string;
  /** Offset of `raw` in the sentence text: `text.slice(start, start + raw.length) === raw`. */
  start: number;
  /** Exact text of the number and any interval read with it (not the duration word). */
  raw: string;
  value: number;
  interval: [number, number] | null;
  duration: "days" | "months" | "years" | null;
  /** A `.` or `·` in the number's own text. */
  hasDecimal: boolean;
}

/** A number with thousands separators, a plain number, or a leading-dot decimal (`.85`); `·` is accepted as the decimal point. */
const NUMBER = /\d{1,3}(?:,\d{3})+(?:[.·]\d+)?|\d+(?:[.·]\d+)?|(?<![\w.·])[.·]\d+/g;
const DURATION = /\s*(days?|weeks?|months?|years?)\b/y;
const P_VALUE = /\b[pP]\s*[=<>≤≥]\s*$/;
const CITATION_BODY = /^[\d,\s\-–]+$/;

/** True when the number at `start..end` sits inside `[...]` holding only digits, commas, spaces and dashes. */
function inCitation(text: string, start: number, end: number): boolean {
  const open = text.lastIndexOf("[", start);
  if (open < 0 || text.slice(open, start).includes("]")) return false;
  const close = text.indexOf("]", end);
  return close >= 0 && CITATION_BODY.test(text.slice(open + 1, close));
}

/**
 * SPEC-031 D1: list every number in a sentence as a candidate, in text order, for the model to label.
 * Code only finds the numbers; skipped are percentages, p-values, 4-digit years (1900-2100) and
 * citation numbers, and numbers glued to letters (`T2`, `IL-6`, `5mg`). An interval written with a number is part of its candidate, and a following
 * `days`, `months` or `years` sets `duration` (`weeks` has no unit in the schema, so it gives null).
 */
export function listCandidates(sentence: EvidenceSentence): Candidate[] {
  const text = sentence.text;
  const out: Candidate[] = [];
  const re = new RegExp(NUMBER.source, "g");
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    const start = m.index;
    const numEnd = start + m[0].length;
    const own = m[0];
    const value = Number(own.replace(/,/g, "").replace("·", "."));
    const pct = /^\s*%/.exec(text.slice(numEnd, numEnd + 3));
    if (pct) {
      // A percentage is skipped together with an interval written right after it.
      const after = readInterval(text, numEnd + pct[0].length, value);
      if (after) re.lastIndex = after.end;
      continue;
    }
    const before = text[start - 1] ?? "";
    const glued =
      /\p{L}/u.test(before) ||
      (before === "-" && /\p{L}/u.test(text[start - 2] ?? "")) ||
      /\p{L}/u.test(text[numEnd] ?? "");
    const skip =
      glued ||
      P_VALUE.test(text.slice(0, start)) ||
      (/^\d{4}$/.test(own) && value >= 1900 && value <= 2100) ||
      inCitation(text, start, numEnd);
    if (skip) continue;

    const read = readInterval(text, numEnd, value);
    const end = read ? read.end : numEnd;
    DURATION.lastIndex = end;
    const d = DURATION.exec(text);
    const word = d ? d[1].toLowerCase().replace(/s$/, "") : null;
    const duration = word === "day" ? "days" : word === "month" ? "months" : word === "year" ? "years" : null;

    out.push({
      id: `${sentence.id}#${out.length + 1}`,
      sentenceId: sentence.id,
      start,
      raw: text.slice(start, end),
      value,
      interval: read ? read.interval : null,
      duration,
      hasDecimal: /[.·]/.test(own),
    });
    re.lastIndex = end; // an interval's bounds are not listed again
  }
  return out;
}
