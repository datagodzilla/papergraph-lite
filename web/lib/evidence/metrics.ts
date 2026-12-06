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
 * Anything unclear is left out. SPEC-010 adds lists, plural or distant names and a carry across
 * sentences (D8); every ratio reached that way needs a valid interval.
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
 * Units: mg, µg/ug/mcg, ng, g, kg, ml/mL, l/L, h, hr, min, s, sec/seconds, times, fold, bpm, beats, breaths, mmHg, %,
 * and (fix round 2, m2) mmol, µmol, nmol, IU. A slash before a number is a rate (`/1000`).
 */
const UNIT_WORD = String.raw`(?:mg|[µμ]g|ug|mcg|ng|kg|g|ml|mL|l|L|h|hr|hrs|min(?:utes?)?|s|sec(?:onds?)?|times|fold|bpm|beats|breaths|mmHg|mmol|[µμn]mol|IU)\b`;
const UNIT_GUARD = String.raw`(?!\s*(?:${UNIT_WORD}|%)|[·/×][A-Za-z]|\s*\/\s*\d)`;
/** List and carried values (D8) also must not be durations, rates or counts: `12.5 (10.1-14.2) months`, `4.2 per 1000`. */
const LIST_GUARD = String.raw`(?!\s*(?:${UNIT_WORD}|%|(?:days?|weeks?|months?|years?|per|events?|deaths?|cases?|person-years)\b)|[·/×][A-Za-z]|\s*\/\s*\d)`;
const DASH = String.raw`(?:\s*[–—-]\s*|\s+to\s+)`;
const BODY = String.raw`(${NUM})${DASH}(${NUM})`;
/** `[1.01, 1.42]`: a comma between the bounds only inside square brackets. */
const PAIR = String.raw`\[\s*(${NUM})\s*,\s*(${NUM})\s*\]`;
const CI = String.raw`95\s*%\s*(?:CI|confidence interval)\s*[,:=]?\s*`;

/** Four interval shapes, each tried at the end of a value. */
const INTERVALS = [
  new RegExp(String.raw`\s*\(\s*${CI}(?:${BODY}|${PAIR})\s*\)`, "y"),
  new RegExp(String.raw`\s*[,;]\s*${CI}(?:${BODY}|${PAIR})`, "y"),
  new RegExp(String.raw`\s*\(\s*${BODY}\s*\)`, "y"),
  new RegExp(String.raw`\s*\[\s*(?:95\s*%\s*)?(?:CI|confidence interval)\s*[,:=]?\s*${BODY}\s*\]`, "y"),
];

const num = (s: string): number => Number(s.replace("·", "."));
const decimals = (s: string): number => s.split(/[.·]/)[1]?.length ?? 0;

interface Found {
  start: number;
  metric: Omit<Metric, "sentenceId">;
  /** A named ratio written `<v>; <interval>`, the shape D8(d) carries to later sentences. */
  semi?: boolean;
}

/** Read an interval that starts at `pos`. Kept only if low <= high and the value lies between them. */
function readInterval(text: string, pos: number, value: number): { end: number; interval: [number, number] } | null {
  for (const re of INTERVALS) {
    re.lastIndex = pos;
    const m = re.exec(text);
    if (!m) continue;
    const lo = num(m[1] ?? m[3]);
    const hi = num(m[2] ?? m[4]);
    if (lo <= hi && lo <= value && value <= hi) return { end: pos + m[0].length, interval: [lo, hi] };
    return null; // an interval was written but is inconsistent: leave it out
  }
  return null;
}

type RatioKind = "or" | "hr" | "rr";
type ValueKind = "auc" | RatioKind;

/** A bracketed short name after the full name (D7): `odds ratio [OR]`, `curve (AUC)`. */
const bracketed = (names: string): string => String.raw`(?:\s*[\[(]\s*(?:${names})\s*[\])])?`;

/** Words that end a list label or a distant name (D8): links, verbs, negation and any metric name. */
const STOP = String.raw`(?:and|or|vs|versus|compared|was|were|is|are|than|not|no)\b`;
const NAME_WORD = String.raw`(?:a?S?HRs?|sHRs?|a?ORs?|a?RRs?|AUC\w*|AUROC\w*|[Rr]atios?|[Rr]isks?|[Ss]tatistics?|[Ii]nd(?:ex|ices|exes)|[Cc]urves?|p)\b`;
const WORD = String.raw`(?!${STOP})(?!${NAME_WORD})[A-Za-z][\w-]*`;
/** Names of other measures (fix C1). `score` followed by a short tag (`score A`) is a model name, not a measure. */
const MEASURE = String.raw`(?:${["sensitivity", "specificity", "accuracy", "calibration", "slope", "brier", "mean", "median", "difference", "rates?", "incidence", "prevalence", "beta", "coefficient", "survival", "predictive", "likelihood", "kappa", "pressure", "concentrations?", "levels?", "counts?", "duration", "length", "age", "weight", "height"]
  .map((x) => `[${x[0].toUpperCase()}${x[0]}]${x.slice(1)}`)
  .join("|")}|PPV|NPV|NNT|NNH|BMI|IRR|SMD|MD|[Ss]cores?(?!\s+[A-Z\d]{1,3}\b))\b`;
/** A label word: as `WORD`, and not a measure name. */
const TAG_WORD = String.raw`(?!${MEASURE})${WORD}`;
/** A plural or distant name reaches its values through one of these verbs. */
const VERB = String.raw`(?:were|was|are|is|(?:de|in)creased to|(?:fell|rose|dropped) to)`;
/** Group 1 is set for a plural name; group 2 is the first value. */
const distant = (names: string, plural: string): RegExp =>
  new RegExp(
    String.raw`(?:(${plural})(?:\s+${WORD}){0,6}?|(?:${names})(?:\s+${WORD}){1,6}?)\s+${VERB}\s+(${NUM})${END}${LIST_GUARD}`,
    "g",
  );

/**
 * Up to four words or a `T2:` tag around the joiner `,` `;` `and` `or`. Groups 1 and 2 are labels; 3 the value.
 * A label is a plain subgroup tag led by a preposition (`for model B`, `in validation`), never a measure name (fix C1).
 */
const LABEL = String.raw`(?:in|for|among|at|with|on|by|during|after|before|within|from)(?:\s+${TAG_WORD}){0,3}`;
const TAG = String.raw`[A-Za-z]{1,3}\d{1,2}\s*:\s*`;
const LIST_ITEM = new RegExp(
  String.raw`(\s+${LABEL})?(?:\s*[,;]\s*(?:(?:and|or)\s+)?|\s+(?:and|or)\s+)(${TAG}|${LABEL}\s*[,:]\s*)?(${NUM})${END}${LIST_GUARD}`,
  "y",
);
const LIST_GUARD_AT = new RegExp(LIST_GUARD, "y");

/** Fix round 2 (m3): a ratio reached through a list, a distant name or the carry is at most 20, its interval within (0, 50]. */
const plausibleRatio = (value: number, [lo, hi]: [number, number]): boolean => value > 0 && value <= 20 && lo > 0 && hi <= 50;

/** D8: a ratio needs a valid, plausible interval; an AUC meets the AUC rules and has an interval, or `bare` lets it go without. */
function valid(kind: ValueKind, valueText: string, value: number, interval: [number, number] | null, bare: boolean): boolean {
  if (kind === "auc") return decimals(valueText) >= 2 && value >= 0.5 && value <= 1 && (interval !== null || bare);
  return interval !== null && plausibleRatio(value, interval);
}

/** Read the value at `at` and its interval, keep it if `valid`. Returns where it ends, or -1 when a unit follows. */
function take(
  text: string,
  kind: ValueKind,
  start: number,
  at: number,
  valueText: string,
  bare: boolean,
  taken: Set<number>,
  out: Found[],
): number {
  const value = num(valueText);
  let end = at + valueText.length;
  const iv = readInterval(text, end, value);
  if (iv) {
    end = iv.end;
    LIST_GUARD_AT.lastIndex = end;
    if (!LIST_GUARD_AT.test(text)) return -1;
  }
  if (!taken.has(at) && valid(kind, valueText, value, iv ? iv.interval : null, bare)) {
    taken.add(at);
    out.push({ start, metric: { kind, value, unit: null, interval: iv ? iv.interval : null, raw: text.slice(start, end) } });
  }
  return end;
}

/** D8(a): further values of the same kind after `pos`. A label before an AUC lets it go without an interval. */
function readList(text: string, pos: number, kind: ValueKind, bare: boolean, taken: Set<number>, out: Found[]): void {
  for (let i = 0; i < 8 && pos >= 0; i++) {
    LIST_ITEM.lastIndex = pos;
    const m = LIST_ITEM.exec(text);
    if (!m) return;
    const at = pos + m[0].length - m[3].length;
    pos = take(text, kind, at, at, m[3], bare || m[1] !== undefined || m[2] !== undefined, taken, out);
  }
}

/** D8(b): a plural or distant name. Plural AUC names may list values without an interval (D8c). */
function findDistant(text: string, kind: ValueKind, re: RegExp, taken: Set<number>, out: Found[]): void {
  for (const m of text.matchAll(re)) {
    const at = m.index + m[0].length - m[2].length;
    const bare = kind === "auc" && m[1] !== undefined;
    readList(text, take(text, kind, m.index, at, m[2], bare, taken, out), kind, bare, taken, out);
  }
}

const AUC_NAME = String.raw`(?<!\w)(?:AUC(?:[- ]?ROC)?|AUROC|[Cc][- ]statistic|[Cc][- ]index|[Cc]oncordance (?:statistic|index)|[Aa]rea under the (?:(?:receiver operating characteristic|ROC) )?curve|[Cc]urve(?=\s*[[(]\s*(?:AUC|AUROC)\b))`;
const AUC_PLURAL = String.raw`(?<!\w)(?:AUCs|AUROCs|[Cc][- ]statistics|[Cc][- ]ind(?:ices|exes)|[Cc]oncordance (?:statistics|indices)|[Aa]reas under the (?:(?:receiver operating characteristic|ROC) )?curves)`;
const AUC_RE = new RegExp(`${AUC_NAME}${bracketed(AUC_NAME)}${CONNECT}(${NUM})${END}${UNIT_GUARD}`, "g");
const AUC_SECOND = new RegExp(String.raw`\s+(?:vs\.?|versus|compared with)\s+(${NUM})${END}${UNIT_GUARD}`, "y");
const AUC_DISTANT = distant(AUC_NAME, AUC_PLURAL);
const AUC_NAMED = new RegExp(`${AUC_PLURAL}|${AUC_NAME}`);

function findAuc(text: string, out: Found[], taken: Set<number>): void {
  for (const m of text.matchAll(AUC_RE)) {
    const valueText = m[1];
    const value = num(valueText);
    if (decimals(valueText) < 2 || value < 0.5 || value > 1) continue;
    const start = m.index;
    let end = start + m[0].length;
    taken.add(end - valueText.length);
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
        taken.add(end + s[0].length - s[1].length);
        out.push({
          start: end + s[0].length - s[1].length,
          metric: { kind: "auc", value: second, unit: null, interval: null, raw: s[1] },
        });
      }
    } else {
      readList(text, end, "auc", false, taken, out);
    }
  }
  findDistant(text, "auc", AUC_DISTANT, taken, out);
}

/** Kind, names (subhazard counts as hr) and plural names. */
const RATIOS: readonly (readonly [RatioKind, string, string])[] = [
  ["or", String.raw`[Oo]dds [Rr]atio|aOR|OR`, String.raw`[Oo]dds [Rr]atios|a?ORs`],
  [
    "hr",
    String.raw`[Hh]azard [Rr]atio|[Ss]ub-?hazard [Rr]atio|aSHR|aHR|sHR|SHR|HR`,
    String.raw`(?:[Ss]ub-?)?[Hh]azard [Rr]atios|a?HRs`,
  ],
  ["rr", String.raw`[Rr]isk [Rr]atio|[Rr]elative [Rr]isk|aRR|RR`, String.raw`[Rr]isk [Rr]atios|[Rr]elative [Rr]isks|a?RRs`],
];
// A "ratio" followed by a unit is not a ratio (HR 72.5 bpm, OR 1.2 mg/day).
const RATIO_UNIT_GUARD = UNIT_GUARD;
const RATIO_RES = RATIOS.map(([kind, names, plural]) => ({
  kind,
  direct: new RegExp(String.raw`(?<!\w)(?:${names})${bracketed(names)}${CONNECT}(${NUM})${END}${RATIO_UNIT_GUARD}`, "g"),
  far: distant(String.raw`(?<!\w)(?:${names})`, String.raw`(?<!\w)(?:${plural})`),
  named: new RegExp(String.raw`(?<!\w)(?:${plural}|${names})(?!\w)`),
}));

function findRatios(text: string, out: Found[], taken: Set<number>): void {
  for (const { kind, direct, far } of RATIO_RES) {
    for (const m of text.matchAll(direct)) {
      const value = num(m[1]);
      if (!(value > 0)) continue;
      const start = m.index;
      let end = start + m[0].length;
      taken.add(end - m[1].length);
      const semi = /^\s*;/.test(text.slice(end));
      const iv = readInterval(text, end, value);
      if (iv) end = iv.end;
      out.push({
        start,
        semi: semi && iv !== null,
        metric: { kind, value, unit: null, interval: iv ? iv.interval : null, raw: text.slice(start, end) },
      });
      readList(text, end, kind, false, taken, out);
    }
    findDistant(text, kind, far, taken, out);
  }
}

/** D8(d): `(<v>; <lo>-<hi>)` with no name, read as the kind the abstract named earlier in that shape. */
const CARRIED = new RegExp(String.raw`\(\s*(${NUM})\s*;\s*${BODY}\s*\)`, "g");

/** Fix I1: the parenthesis must follow an outcome word, not a number (with its unit) or `was`/`were`. */
const CARRY_AFTER_WORD = /[A-Za-z]\s*$/;
const CARRY_NOT_AFTER = /(?:\d[\d.,·]*%?(?:\s+[A-Za-z-]+)?|\b(?:was|were|is|are))\s*$/i;

function findCarried(text: string, kind: RatioKind, out: Found[]): void {
  for (const m of text.matchAll(CARRIED)) {
    const [value, lo, hi] = [num(m[1]), num(m[2]), num(m[3])];
    if (!(lo <= value && value <= hi && plausibleRatio(value, [lo, hi]))) continue;
    const before = text.slice(0, m.index);
    if (!CARRY_AFTER_WORD.test(before) || CARRY_NOT_AFTER.test(before)) continue;
    LIST_GUARD_AT.lastIndex = m.index + m[0].length;
    if (!LIST_GUARD_AT.test(text)) continue;
    if (out.some((f) => m.index >= f.start && m.index < f.start + f.metric.raw.length)) continue;
    out.push({ start: m.index, metric: { kind, value, unit: null, interval: [lo, hi], raw: m[0] } });
  }
}

/** The spaces that may join thousands (D4): space, thin space, narrow no-break space. */
const SPACE = String.raw`[\u0020\u2009\u202f]`;
/** Fix I3 and m4: after these words a number is a label (`phase 2 120 patients`), never the first group of a thousands number. */
const TIME_WORD = String.raw`\b(?:phase|week|month|day|year|visit|cycle|stage|grade|step|period|wave|cohort|group|arm|aged?|site|centre|center|study|trial|model)s?\s+`;
/** Whole numbers, with `,` or a space between thousands (27,714; 18 016). Sample size only. */
const INT = String.raw`(?:\d{1,3}(?:,\d{3})+|(?<!${TIME_WORD})\d{1,3}(?:${SPACE}\d{3})+|\d+)`;
const INT_END = String.raw`(?!\d|,\d|[.·]\d|${SPACE}\d{3}(?!\d))`;
/** People words for sample size (D5e): the shared group words plus a few kept here only. */
const PEOPLE = `(?:${[...GROUP_WORDS, "people", "recipients", "users", "cases", "women", "men"].join("|")})`;
/**
 * Up to three words between a size and its people word (D5a): no link, verb-like word, time, study unit or outcome noun,
 * and no `-ing` word. A participle is an adjective here (`1,204 hospitalized patients`); see `gapOk` for verbs.
 */
const SIZE_WORD = String.raw`(?!(?:of|in|with|from|for|at|on|to|by|and|or|than|per|who|whose|that|which|among|about|between|within|into|across|during|after|before|without|under|over|were|was|is|are|had|has|have|aged|years?|months?|weeks?|days?|studies|trials|cohorts|sites|centres|centers|hospitals|countries|practices|groups|arms|deaths|events|visits|papers|articles|reports|records|RCTs|episodes)\b)[A-Za-z][A-Za-z-]*(?<!ing)`;
/** ISSUE-014: a disease or stage label (`type 2`, `stage III`) is one gap item: `312 type 2 diabetes patients`. */
const LABEL_PAIR = String.raw`(?:type|stage|grade|class)\s+(?:\d+|[IVX]+)\b`;
const SIZE_WORDS = String.raw`(?:\s+(?:${LABEL_PAIR}|${SIZE_WORD})){0,3}`;
/** ISSUE-014: a number right after one of these words is part of a label (`Type 2 diabetes patients`), not a size. */
const LABEL_BEFORE = /\b(?:type|stage|grade|class|phase)\s+$/i;
/** A plural noun (`physicians`, `ICUs`), not `-ss`, `-us` or `-is`. */
const PLURAL_NOUN = /^(?:[A-Za-z-]*[a-z]|[A-Z]{2,})s$/;
const NOT_PLURAL = /(?:ss|us|is)$/; // case-sensitive: `ICUs` is plural
/** Singular words that end in -s (`diabetes mellitus patients`), so not counted plurals (ISSUE-014 N2). */
const SINGULAR_S = /^(?:diabetes|herpes|measles|mumps|rabies|scabies|shingles|rickets|series|species)$/i;
/**
 * Fix C2 (round 2): a plural noun followed by more words in the gap means the number counts that noun
 * (`25 physicians prospectively recruited patients`), so the gap is refused.
 */
const gapOk = (gap: string): boolean =>
  !gap
    .trim()
    .split(/\s+/)
    .slice(0, -1)
    .some((x) => PLURAL_NOUN.test(x) && !NOT_PLURAL.test(x) && !SINGULAR_S.test(x));
/** `2.4 million` (group 1) or a whole number (group 2). */
const COUNT = String.raw`(?:(\d+(?:\.\d+)?)\s+million|(${INT}))`;
const N_EQ = new RegExp(String.raw`(?<!\w)[nN]\s*=\s*(${INT})${INT_END}`, "g");
const N_GROUP = new RegExp(
  String.raw`(?<![\d,.·]|(?<!${TIME_WORD})\b\d+${SPACE})${COUNT}${INT_END}(${SIZE_WORDS})\s+(${PEOPLE})\b`,
  "gi",
);
/** D5(d): `and <n> <people word>` straight after a cued size; `controls` counts here. */
const N_AND = new RegExp(String.raw`\s*,?\s+and\s+${COUNT}${INT_END}(${SIZE_WORDS})\s+(?:${PEOPLE}|controls)\b`, "yi");
/** A number before a group word counts only with an enrolment cue: just before the number, or just after the group word. */
const CUE_BEFORE =
  /(?:^|\W)(?:a total of|total of|cohort of|sample of|including|included|enrolled|recruited|comprising|involving|consisted of|data from|in total,?)\s+$|^\s*of the\s+$/i;
/** `312 patients [with type 2 diabetes] were included`: a short `with` phrase may sit before the cue (ISSUE-014). */
const CUE_AFTER =
  /^\s+(?:with\s+[^.;,]{1,40}?\s+)?(?:were|was)\s+(?:included|enrolled|recruited|analy[sz]ed|studied|randomi[sz]ed)\b/i;
/** `with` counts only right before the number and a person word: `patients with 3 admissions` is not a size. */
const CUE_WITH = /(?:^|\W)with\s+$/i;
/** Fix I4: `compared with 120 patients` is a comparison arm, not the study size. */
const NOT_WITH = /(?:compared|associated|treated|combination|together)\s+with\s+$/i;
/** Fix I4: `among` counts unless a percentage or rate comes before it in the same clause (`12% among 845 patients`). */
const CUE_AMONG = /(?:^|\W)among\s+$/i;
const RATE_IN_CLAUSE = /%|\brates?\b|\bper\b/i;
/** `30 patients per arm`, `40 patients in each group`, `200 patients or more`: not the study size. */
const PER_GROUP = /^\s+(?:per|each|in each|or (?:more|fewer|less|greater))\b/i;
const STAYS = /^(?:admissions|hospitalizations)$/i;
const PERSON_WORD = new RegExp(`^${PEOPLE}$`, "i");
/** A number that ends a range: `3 to 412`, `3-412`. */
const RANGE_END = /(?:\bto|[–—-])\s*$/i;
const BARE_YEAR = /^(?:19|20)\d{2}$/;

const count = (million: string | undefined, int: string): number =>
  million ? Math.round(Number(million) * 1e6) : Number(int.replace(/[,\s]/g, ""));
const opens = (s: string): number => s.split("(").length - s.split(")").length;

function findN(text: string, out: Found[]): void {
  const mine: Found[] = [];
  const cuedEnds: number[] = [];
  for (const m of text.matchAll(N_GROUP)) {
    const value = count(m[1], m[2]);
    if (!(value > 0) || (m[2] && BARE_YEAR.test(m[2]))) continue;
    const before = text.slice(0, m.index);
    if (RANGE_END.test(before) || LABEL_BEFORE.test(before) || !gapOk(m[3])) continue;
    const end = m.index + m[0].length;
    if (PER_GROUP.test(text.slice(end))) continue;
    const withCue = CUE_WITH.test(before) && !NOT_WITH.test(before) && !m[3] && !STAYS.test(m[4]);
    const amongCue = CUE_AMONG.test(before) && !RATE_IN_CLAUSE.test(before.split(/[,;:]/).pop() ?? "");
    if (!CUE_BEFORE.test(before) && !CUE_AFTER.test(text.slice(end)) && !withCue && !amongCue) continue;
    mine.push({ start: m.index, metric: { kind: "n", value, unit: null, interval: null, raw: m[0] } });
    cuedEnds.push(end);
    N_AND.lastIndex = end;
    const a = N_AND.exec(text);
    const second = a ? count(a[1], a[2]) : 0;
    if (a && second > 0 && !(a[2] && BARE_YEAR.test(a[2])) && gapOk(a[3])) {
      const at = end + a[0].search(/\d/);
      mine.push({ start: at, metric: { kind: "n", value: second, unit: null, interval: null, raw: text.slice(at, end + a[0].length) } });
    }
  }
  const eqs: Found[] = [];
  for (const m of text.matchAll(N_EQ)) {
    const value = Number(m[1].replace(/[,\s]/g, ""));
    // D6(a): an `n =` inside a parenthesis after a cued size is a subgroup.
    if (cuedEnds.some((e) => e <= m.index && opens(text.slice(e, m.index)) > 0)) continue;
    if (value > 0) eqs.push({ start: m.index, metric: { kind: "n", value, unit: null, interval: null, raw: m[0] } });
  }
  // D6(b): three or more `n =` with no people word just before any of them count items, not people.
  const lastWords = (i: number) => text.slice(0, i).split(/[^A-Za-z]+/).filter(Boolean).slice(-3);
  if (eqs.length < 3 || eqs.some((f) => lastWords(f.start).some((x) => PERSON_WORD.test(x)))) mine.push(...eqs);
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
/** D9: `followed (up) for (a median of) 6.2 years` and `a mean 9-month follow-up` (median or mean required, fix I2). */
const FOLLOWED = new RegExp(
  String.raw`(?<!\w)followed(?: up)? for (?:an? )?(?:(?:median|mean) (?:of )?)?(\d+(?:[.·]\d+)?)\s+(days?|months?|years?)\b`,
  "gi",
);
const FOLLOW_UP_COMPOUND = new RegExp(
  String.raw`(?<!\w)(?:median|mean)\s+(\d+(?:[.·]\d+)?)[- ](days?|months?|years?)[- ]follow[- ]up\b`,
  "gi",
);

function findFollowUp(text: string, out: Found[]): void {
  for (const re of [FOLLOW_UP, FOLLOWED, FOLLOW_UP_COMPOUND]) {
    for (const m of text.matchAll(re)) {
      const value = num(m[1]);
      if (!(value > 0)) continue;
      const unit = `${m[2].toLowerCase().replace(/s$/, "")}s` as "days" | "months" | "years";
      out.push({ start: m.index, metric: { kind: "follow_up", value, unit, interval: null, raw: m[0] } });
    }
  }
}

/** Pull AUC, ratios, sample size and follow-up out of sentences. Text order within a sentence, input order across. */
export function extractMetrics(sentences: EvidenceSentence[]): Metric[] {
  const all: Metric[] = [];
  // D8(d), per abstract: the kinds named so far (AUC included, fix I1), and the kind to carry once it was named as `<v>; <interval>`.
  let pmid: string | null = null;
  let named = new Set<ValueKind>();
  let carry: RatioKind | null = null;
  for (const s of sentences) {
    if (s.pmid !== pmid) [pmid, named, carry] = [s.pmid, new Set(), null];
    const found: Found[] = [];
    const taken = new Set<number>();
    findAuc(s.text, found, taken);
    findRatios(s.text, found, taken);
    findN(s.text, found);
    findFollowUp(s.text, found);
    for (const r of RATIO_RES) if (r.named.test(s.text)) named.add(r.kind);
    if (AUC_NAMED.test(s.text)) named.add("auc");
    if (named.size === 1) {
      if (carry) findCarried(s.text, carry, found);
      else carry = (found.find((f) => f.semi)?.metric.kind as RatioKind | undefined) ?? null;
    }
    found.sort((a, b) => a.start - b.start);
    for (const f of found) all.push({ ...f.metric, sentenceId: s.id });
  }
  return all;
}
