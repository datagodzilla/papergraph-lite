import { listCandidates, type Candidate } from "@/lib/evidence/candidates";
import { extractMetrics, type Metric } from "@/lib/evidence/metrics";
import type { EvidenceSentence } from "@/lib/evidence/sentences";

export type MetricKind = Metric["kind"];
export const KINDS: readonly MetricKind[] = ["auc", "or", "hr", "rr", "n", "follow_up"];

/** One cue: `exact` cues are short abbreviations that match as whole words in their written case only. */
interface Cue {
  text: string;
  exact?: boolean;
}
const exact = (text: string): Cue => ({ text, exact: true });
const word = (text: string): Cue => ({ text });

const CUES: Record<MetricKind, Cue[]> = {
  hr: [exact("HR"), exact("HRs"), exact("aHR"), exact("sHR"), word("hazard ratio"), word("hazard ratios")],
  or: [exact("OR"), exact("ORs"), exact("aOR"), word("odds ratio"), word("odds ratios")],
  rr: [
    exact("RR"), exact("aRR"), exact("IRR"), exact("aIRR"),
    word("relative risk"), word("risk ratio"), word("rate ratio"), word("incidence rate ratio"),
  ],
  auc: [
    exact("AUC"), exact("AUROC"), exact("ROC"),
    word("C-statistic"), word("C-index"), word("concordance"), word("area under the curve"),
    word("discriminated"), word("discrimination"),
  ],
  n: ["patients", "participants", "adults", "children", "women", "men", "individuals", "enrolled", "included", "cohort"].map(word),
  follow_up: [word("follow-up"), word("followed"), word("median follow-up")],
};

const BUCKETS = ["d0-1", "d2-4", "d5-10", "d11+"] as const;
const AFTER_CLASSES = ["population", "duration", "outcome", "per"] as const;
const SHAPES = [
  "decimal", "dp1", "dp2", "dp3+", "interval", "grouped", "lt1", "1to10", "10to1000", "ge1000",
] as const;

const AFTER_WORDS: Record<(typeof AFTER_CLASSES)[number], ReadonlySet<string>> = {
  population: new Set([
    "patient", "patients", "participant", "participants", "adult", "adults", "child", "children",
    "woman", "women", "man", "men", "individual", "individuals", "people", "subjects",
  ]),
  duration: new Set(["day", "days", "week", "weeks", "month", "months", "year", "years"]),
  outcome: new Set(["event", "events", "death", "deaths", "case", "cases"]),
  per: new Set(["per"]),
};

/** The whole feature vocabulary, shared by all six kinds (SPEC-033 R1), sorted. */
export const FEATURE_NAMES: readonly string[] = [
  ...KINDS.flatMap((k) => BUCKETS.map((b) => `cue:${k}:${b}`)),
  ...AFTER_CLASSES.map((a) => `after:${a}`),
  ...SHAPES.map((s) => `shape:${s}`),
  ...KINDS.map((k) => `pattern:${k}`),
].sort();

export interface FeaturedCandidate {
  candidate: Candidate;
  /** Active feature names, sorted, each in `FEATURE_NAMES`. */
  features: string[];
}

const ESCAPE = /[.*+?^${}()|[\]\\]/g;
const WORD_START = "(?<![\\p{L}\\p{N}])";
const WORD_END = "(?![\\p{L}\\p{N}])";
const WORD_TOKEN = /[\p{L}\p{N}]+/gu;

function cueRegex(cues: Cue[], flags: string): RegExp | null {
  if (cues.length === 0) return null;
  const alts = cues
    .map((c) => c.text)
    .sort((a, b) => b.length - a.length)
    .map((t) => t.replace(ESCAPE, "\\$&").replace(/ /g, "\\s+"));
  return new RegExp(`${WORD_START}(?:${alts.join("|")})${WORD_END}`, flags);
}

/** Per kind: case-insensitive cues and case-exact abbreviations, matched apart. */
const CUE_REGEXES: Record<MetricKind, RegExp[]> = Object.fromEntries(
  KINDS.map((k) => [
    k,
    [cueRegex(CUES[k].filter((c) => !c.exact), "giu"), cueRegex(CUES[k].filter((c) => c.exact), "gu")].filter(
      (r): r is RegExp => r !== null,
    ),
  ]),
) as Record<MetricKind, RegExp[]>;

function bucket(distance: number): (typeof BUCKETS)[number] {
  return distance <= 1 ? "d0-1" : distance <= 4 ? "d2-4" : distance <= 10 ? "d5-10" : "d11+";
}

/** Cue features: for each kind the nearest cue that ends before the number, bucketed by words in between. */
function cueFeatures(text: string, start: number, out: Set<string>): void {
  for (const k of KINDS) {
    let nearest = -1;
    for (const base of CUE_REGEXES[k]) {
      const re = new RegExp(base.source, base.flags);
      let m: RegExpExecArray | null;
      while ((m = re.exec(text)) !== null) {
        const end = m.index + m[0].length;
        if (end <= start && end > nearest) nearest = end;
      }
    }
    if (nearest >= 0) {
      const between = text.slice(nearest, start).match(WORD_TOKEN) ?? [];
      out.add(`cue:${k}:${bucket(between.length)}`);
    }
  }
}

function afterFeature(text: string, end: number, out: Set<string>): void {
  const m = /^[^\p{L}\p{N}]*([\p{L}]+)/u.exec(text.slice(end));
  if (!m) return;
  const w = m[1].toLowerCase();
  for (const cls of AFTER_CLASSES) if (AFTER_WORDS[cls].has(w)) out.add(`after:${cls}`);
}

/** The number's own text at the start of `raw` (before any interval or `million`). */
const OWN_NUMBER =
  /^(?:\d{1,3}(?:,\d{3})+(?:[.·]\d+)?|\d{1,3}(?:[ \u2009\u202F]\d{3}(?!\d))+(?:[.·]\d+)?|\d+(?:[.·]\d+)?|[.·]\d+)/;

function shapeFeatures(c: Candidate, out: Set<string>): void {
  const own = OWN_NUMBER.exec(c.raw)?.[0] ?? "";
  if (c.hasDecimal) {
    out.add("shape:decimal");
    const dp = own.split(/[.·]/)[1]?.length ?? 0;
    out.add(dp >= 3 ? "shape:dp3+" : dp === 2 ? "shape:dp2" : "shape:dp1");
  }
  if (c.interval !== null) out.add("shape:interval");
  if (/,|[ \u2009\u202F]/.test(own)) out.add("shape:grouped");
  const v = c.value;
  out.add(v < 1 ? "shape:lt1" : v < 10 ? "shape:1to10" : v < 1000 ? "shape:10to1000" : "shape:ge1000");
}

/**
 * SPEC-033 D2: the binary features of every number candidate in a paper, in sentence order then text order.
 * Cue, after-word and shape features read the sentence; `pattern:<kind>` fires when the strict rules in
 * `extractMetrics` read the same number (same sentence, same value) as that kind.
 */
export function paperFeatures(sentences: EvidenceSentence[]): FeaturedCandidate[] {
  const metrics = extractMetrics(sentences);
  const byId = new Map(sentences.map((s) => [s.id, s]));
  const out: FeaturedCandidate[] = [];
  for (const s of sentences) {
    for (const c of listCandidates(s)) {
      const f = new Set<string>();
      const text = byId.get(c.sentenceId)?.text ?? s.text;
      cueFeatures(text, c.start, f);
      afterFeature(text, c.start + c.raw.length, f);
      shapeFeatures(c, f);
      for (const m of metrics) {
        if (m.sentenceId === c.sentenceId && Math.abs(m.value - c.value) < 1e-9) f.add(`pattern:${m.kind}`);
      }
      out.push({ candidate: c, features: [...f].sort() });
    }
  }
  return out;
}
