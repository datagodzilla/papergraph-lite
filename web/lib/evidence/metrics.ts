import { GROUP_WORDS } from "@/lib/evidence/criteria";
import type { EvidenceSentence } from "@/lib/evidence/sentences";

export interface Metric {
  kind: "auc" | "or" | "hr" | "rr" | "n" | "follow_up";
  value: number;
  unit: "days" | "months" | "years" | null;
  interval: [number, number] | null;
  /** Exact text from the sentence that the value was read from. */
  raw: string;
  sentenceId: string;
}

/*
 * Rule-based and deliberately strict: a value is kept only when it sits right after its name.
 * Anything unclear is left out.
 */

/** A decimal number; `·` is accepted as the decimal point. */
const NUM = String.raw`\d+[.·]\d+`;
/** What may sit between a name and its value: `,` `:` `=` `of` `was`, or just a space. */
const CONNECT = String.raw`(?:\s*[,:=]\s*|\s+(?:of|was)\s+|\s+)`;
/** A number must not run on into more digits or a percent sign (a final full stop is fine). */
const END = String.raw`(?!\d|%|[.·]\d)`;
/**
 * A value directly followed by a unit is a dose, a rate or a pharmacokinetic value, not a ratio or an AUC
 * (OR 1.2 mg/day, HR 0.9 seconds, AUC 0.85 mg·h/L). Also left out: `·`, `/` or `×` glued to a letter.
 * Units: mg, µg/ug/mcg, ng, g, kg, ml/mL, l/L, h, hr, min, s, sec/seconds, times, fold, bpm, beats, breaths, mmHg, %.
 */
const UNIT_WORD = String.raw`(?:mg|[µμ]g|ug|mcg|ng|kg|g|ml|mL|l|L|h|hr|hrs|min(?:utes?)?|s|sec(?:onds?)?|times|fold|bpm|beats|breaths|mmHg)\b`;
const UNIT_GUARD = String.raw`(?!\s*(?:${UNIT_WORD}|%)|[·/×][A-Za-z])`;
const DASH = String.raw`(?:\s*[–—-]\s*|\s+to\s+)`;
const BODY = String.raw`(${NUM})${DASH}(${NUM})`;
const CI = String.raw`95\s*%\s*(?:CI|confidence interval)\s*[,:=]?\s*`;

/** Three interval shapes, each tried at the end of a value. */
const INTERVALS = [
  new RegExp(String.raw`\s*\(\s*${CI}${BODY}\s*\)`, "y"),
  new RegExp(String.raw`\s*[,;]\s*${CI}${BODY}`, "y"),
  new RegExp(String.raw`\s*\(\s*${BODY}\s*\)`, "y"),
];

const num = (s: string): number => Number(s.replace("·", "."));
const decimals = (s: string): number => s.split(/[.·]/)[1]?.length ?? 0;

interface Found {
  start: number;
  metric: Omit<Metric, "sentenceId">;
}

/** Read an interval that starts at `pos`. Kept only if low <= high and the value lies between them. */
function readInterval(text: string, pos: number, value: number): { end: number; interval: [number, number] } | null {
  for (const re of INTERVALS) {
    re.lastIndex = pos;
    const m = re.exec(text);
    if (!m) continue;
    const lo = num(m[1]);
    const hi = num(m[2]);
    if (lo <= hi && lo <= value && value <= hi) return { end: pos + m[0].length, interval: [lo, hi] };
    return null; // an interval was written but is inconsistent: leave it out
  }
  return null;
}

const AUC_NAME = String.raw`(?<!\w)(?:AUC(?:[- ]?ROC)?|AUROC|[Cc][- ]statistic|[Cc][- ]index|[Cc]oncordance (?:statistic|index)|[Aa]rea under the (?:(?:receiver operating characteristic|ROC) )?curve)`;
const AUC_RE = new RegExp(`${AUC_NAME}${CONNECT}(${NUM})${END}${UNIT_GUARD}`, "g");
const AUC_SECOND = new RegExp(String.raw`\s+(?:vs\.?|versus|compared with)\s+(${NUM})${END}${UNIT_GUARD}`, "y");

function findAuc(text: string, out: Found[]): void {
  for (const m of text.matchAll(AUC_RE)) {
    const valueText = m[1];
    const value = num(valueText);
    if (decimals(valueText) < 2 || value < 0.5 || value > 1) continue;
    const start = m.index;
    let end = start + m[0].length;
    const iv = readInterval(text, end, value);
    if (iv) end = iv.end;
    out.push({
      start,
      metric: { kind: "auc", value, unit: null, interval: iv ? iv.interval : null, raw: text.slice(start, end) },
    });
    AUC_SECOND.lastIndex = end;
    const s = AUC_SECOND.exec(text);
    if (s) {
      const second = num(s[1]);
      if (decimals(s[1]) >= 2 && second >= 0.5 && second <= 1) {
        out.push({
          start: end + s[0].length - s[1].length,
          metric: { kind: "auc", value: second, unit: null, interval: null, raw: s[1] },
        });
      }
    }
  }
}

const RATIOS: readonly (readonly ["or" | "hr" | "rr", string])[] = [
  ["or", String.raw`[Oo]dds [Rr]atio|aOR|OR`],
  ["hr", String.raw`[Hh]azard [Rr]atio|aHR|HR`],
  ["rr", String.raw`[Rr]isk [Rr]atio|[Rr]elative [Rr]isk|aRR|RR`],
];
// A "ratio" followed by a unit is not a ratio (HR 72.5 bpm, OR 1.2 mg/day).
const RATIO_UNIT_GUARD = UNIT_GUARD;

function findRatios(text: string, out: Found[]): void {
  for (const [kind, names] of RATIOS) {
    const re = new RegExp(String.raw`(?<!\w)(?:${names})${CONNECT}(${NUM})${END}${RATIO_UNIT_GUARD}`, "g");
    for (const m of text.matchAll(re)) {
      const value = num(m[1]);
      if (!(value > 0)) continue;
      const start = m.index;
      let end = start + m[0].length;
      const iv = readInterval(text, end, value);
      if (iv) end = iv.end;
      out.push({
        start,
        metric: { kind, value, unit: null, interval: iv ? iv.interval : null, raw: text.slice(start, end) },
      });
    }
  }
}

/** Whole numbers, with `,` as a thousands separator (27,714). Only used for sample size. */
const INT = String.raw`(?:\d{1,3}(?:,\d{3})+|\d+)`;
const INT_END = String.raw`(?!\d|,\d|[.·]\d)`;
const GROUP = `(?:${GROUP_WORDS.join("|")})`;
const N_EQ = new RegExp(String.raw`(?<!\w)[nN]\s*=\s*(${INT})${INT_END}`, "g");
const N_GROUP = new RegExp(String.raw`(?<![\d,.·])(${INT})${INT_END}\s+${GROUP}\b`, "gi");
/** A number before a group word counts only with an enrolment cue: just before the number, or just after the group word. */
const CUE_BEFORE = /(?:^|\W)(?:a total of|total of|cohort of|sample of|including|included|enrolled|recruited|comprising|involving)\s+$/i;
const CUE_AFTER = /^\s+(?:were|was)\s+(?:included|enrolled|recruited|analy[sz]ed|studied|randomi[sz]ed)\b/i;
/** A number that ends a range: `3 to 412`, `3-412`. */
const RANGE_END = /(?:\bto|[–—-])\s*$/i;
const BARE_YEAR = /^(?:19|20)\d{2}$/;

function findN(text: string, out: Found[]): void {
  const mine: Found[] = [];
  for (const m of text.matchAll(N_EQ)) {
    const value = Number(m[1].replace(/,/g, ""));
    if (value > 0) mine.push({ start: m.index, metric: { kind: "n", value, unit: null, interval: null, raw: m[0] } });
  }
  for (const m of text.matchAll(N_GROUP)) {
    const value = Number(m[1].replace(/,/g, ""));
    if (!(value > 0) || BARE_YEAR.test(m[1])) continue;
    const before = text.slice(0, m.index);
    if (RANGE_END.test(before)) continue;
    if (!CUE_BEFORE.test(before) && !CUE_AFTER.test(text.slice(m.index + m[0].length))) continue;
    mine.push({ start: m.index, metric: { kind: "n", value, unit: null, interval: null, raw: m[0] } });
  }
  // The same size written twice in one sentence is one fact: keep the first in text order.
  mine.sort((x, y) => x.start - y.start);
  const seen = new Set<number>();
  for (const f of mine) {
    if (seen.has(f.metric.value)) continue;
    seen.add(f.metric.value);
    out.push(f);
  }
}

const FOLLOW_UP = new RegExp(
  String.raw`(?<!(?:minimum|maximum) )(?<!\w)follow[- ]up(?: (?:duration|time|period))?${CONNECT}(\d+(?:[.·]\d+)?)\s+(days?|months?|years?)\b`,
  "gi",
);

function findFollowUp(text: string, out: Found[]): void {
  for (const m of text.matchAll(FOLLOW_UP)) {
    const value = num(m[1]);
    if (!(value > 0)) continue;
    const unit = `${m[2].toLowerCase().replace(/s$/, "")}s` as "days" | "months" | "years";
    out.push({ start: m.index, metric: { kind: "follow_up", value, unit, interval: null, raw: m[0] } });
  }
}

/** Pull AUC, ratios, sample size and follow-up out of sentences. Text order within a sentence, input order across. */
export function extractMetrics(sentences: EvidenceSentence[]): Metric[] {
  const all: Metric[] = [];
  for (const s of sentences) {
    const found: Found[] = [];
    findAuc(s.text, found);
    findRatios(s.text, found);
    findN(s.text, found);
    findFollowUp(s.text, found);
    found.sort((a, b) => a.start - b.start);
    for (const f of found) all.push({ ...f.metric, sentenceId: s.id });
  }
  return all;
}
