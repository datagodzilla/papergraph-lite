/**
 * The stricter check on model-written summary sentences (SPEC-032 D4). Each sentence must pass six rules, all
 * against the quoted sentences it cites. Pure code: no model, no network. Rule numbers match the spec.
 */
import { DIRECTION_WORDS, GROUNDING_IGNORED, checkNumbers, stem } from "@/lib/answer/checks";
import { extractMetrics, type Metric } from "@/lib/evidence/metrics";
import type { EvidenceSentence } from "@/lib/evidence/sentences";
import { checkOutput } from "@/lib/guards/output";
import { tokenize } from "@/lib/pubmed/query";

/** One sentence of the model's summary and the sentence IDs it cites (SPEC-032 D2). */
export interface SummarySentence {
  text: string;
  sentenceIds: string[];
}

/**
 * What a summary sentence is checked against. `sources` picks rule 4's sources: as written in D4 (cited sentences,
 * their papers' titles and the question), or variant V1 (cited sentences only, SPEC-032 N3).
 */
export interface SummaryContext {
  question: string;
  quoted: EvidenceSentence[];
  /** Paper titles by PMID. */
  titles: Readonly<Record<string, string>>;
  sources?: "cited-title-question" | "cited";
}

export type SummaryRule = 1 | 2 | 3 | 4 | 5 | 6;

/** Words a summary may use without a source (SPEC-032 N2). Negations are deliberately absent. */
export const SUMMARY_REPORTING_WORDS: ReadonlySet<string> = new Set(
  (
    "study studies trial trials author authors report reports reported found find finds show shows showed shown " +
    "observed however while whereas but one two three four five six seven eight nine ten"
  ).split(" "),
);

/** Words that state a direction or effect (SPEC-032 N4: DIRECTION_WORDS plus SPEC-030 AC4), compared by stem. */
export const SUMMARY_DIRECTION_WORDS: ReadonlySet<string> = new Set([
  ...DIRECTION_WORDS,
  ..."reduce increase lower higher improve worse benefit harm protect effect significant associated cause better".split(" "),
]);

const DIRECTION_STEMS = new Set([...SUMMARY_DIRECTION_WORDS].map(stem));
const RISK_OF = /\brisk\s+of\b/i;
const SAME = 1e-9;

function stems(text: string): Set<string> {
  return new Set(tokenize(text).map(stem));
}

function metricsOf(s: EvidenceSentence): Metric[] {
  // One sentence per call, so no value is carried from a sentence that is not cited (as SPEC-030 D2).
  return extractMetrics([s]);
}

/** The rules a summary sentence fails, in rule order; empty when it passes. */
export function summaryRuleFailures(sentence: SummarySentence, ctx: SummaryContext): SummaryRule[] {
  const failed: SummaryRule[] = [];
  const byId = new Map(ctx.quoted.map((s) => [s.id, s]));
  const ids = [...new Set(sentence.sentenceIds)];
  const cited = ids.filter((id) => byId.has(id)).map((id) => byId.get(id) as EvidenceSentence);

  // Rule 1: cites at least one ID, and every ID is a quoted sentence.
  if (ids.length === 0 || cited.length !== ids.length) failed.push(1);

  // Rule 2: every number appears, with the same sign and value, in a cited sentence.
  if (checkNumbers([{ text: sentence.text, citations: cited }]).length > 0) failed.push(2);

  // Rule 3: every score the extractor finds has the same kind and value in a cited sentence.
  const own = extractMetrics([{ id: "summary", pmid: "summary", section: null, text: sentence.text }]);
  const sourceMetrics = cited.flatMap(metricsOf);
  const unmatched = own.some(
    (m) => !sourceMetrics.some((c) => c.kind === m.kind && Math.abs(c.value - m.value) < SAME && c.unit === m.unit),
  );
  if (unmatched) failed.push(3);

  // Rule 4: every content word appears by stem in the allowed sources.
  const citedStems = new Set(cited.flatMap((c) => [...stems(c.text)]));
  const allowed = new Set(citedStems);
  if ((ctx.sources ?? "cited-title-question") === "cited-title-question") {
    for (const c of cited) for (const s of stems(ctx.titles[c.pmid] ?? "")) allowed.add(s);
    for (const s of stems(ctx.question)) allowed.add(s);
  }
  const content = tokenize(sentence.text).filter(
    (w) => w.length > 1 && !/\p{N}/u.test(w) && !GROUNDING_IGNORED.has(w) && !SUMMARY_REPORTING_WORDS.has(w),
  );
  if (content.some((w) => !allowed.has(stem(w)))) failed.push(4);

  // Rule 5: a direction or effect word, or "risk of", only if a cited sentence has it.
  const direction = tokenize(sentence.text).some((w) => DIRECTION_STEMS.has(stem(w)) && !citedStems.has(stem(w)));
  const riskOf = RISK_OF.test(sentence.text) && !cited.some((c) => RISK_OF.test(c.text));
  if (direction || riskOf) failed.push(5);

  // Rule 6: the output guard's identifier and advice rules.
  if (!checkOutput(sentence.text).ok) failed.push(6);

  return failed;
}

/** Check every sentence: keep those that pass, in order, and record the rules each dropped one failed (SPEC-032 D6). */
export function checkSummary(
  sentences: SummarySentence[],
  ctx: SummaryContext,
): { kept: SummarySentence[]; dropped: { index: number; rules: SummaryRule[] }[] } {
  const kept: SummarySentence[] = [];
  const dropped: { index: number; rules: SummaryRule[] }[] = [];
  sentences.forEach((s, index) => {
    const rules = summaryRuleFailures(s, ctx);
    if (rules.length === 0) kept.push(s);
    else dropped.push({ index, rules });
  });
  return { kept, dropped };
}
