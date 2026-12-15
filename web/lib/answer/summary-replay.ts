/**
 * The offline replay of `summaryRuleFailures` over graded summary sentences (SPEC-032 D1). Counts only: the report
 * never carries sentence text, IDs or titles, because the graded set holds abstract text and stays outside the repo.
 */
import { summaryRuleFailures, type SummaryRule, type SummarySentence } from "@/lib/answer/summary-check";
import type { EvidenceSentence } from "@/lib/evidence/sentences";

/** S supported, U unsupported, O faithful but off the question, G no finding or no citation (SPEC-030's grades). */
export type ReplayGrade = "S" | "U" | "O" | "G";

export interface ReplayItem {
  questionId: string;
  model: string;
  question: string;
  /** Every evidence sentence the model was given; rule 1 accepts any of these IDs (SPEC-032 N1). */
  evidence: EvidenceSentence[];
  titles: Record<string, string>;
  sentence: SummarySentence;
  grade: ReplayGrade;
}

export interface ReplayCounts {
  byGrade: Record<ReplayGrade, { total: number; passed: number }>;
  ruleFailures: Record<SummaryRule, number>;
  /** Passing sentences that cite two or more distinct sentences. */
  passedMultiCited: number;
}

export interface ReplayReport {
  total: number;
  /** Rule 4 as written in D4; this decides the gate. */
  asWritten: ReplayCounts;
  /** Variant V1: rule 4 accepts cited sentences only (SPEC-032 N3). Reported, never gating. */
  v1: ReplayCounts;
  gate: { pass: boolean; unsupportedPassed: number; supportedPassed: number };
}

/** D1's thresholds, fixed before the run. */
export const REPLAY_MAX_UNSUPPORTED_PASSED = 0;
export const REPLAY_MIN_SUPPORTED_PASSED = 15;

const GRADES: ReplayGrade[] = ["S", "U", "O", "G"];
const RULES: SummaryRule[] = [1, 2, 3, 4, 5, 6];

function count(items: ReplayItem[], sources: "cited-title-question" | "cited"): ReplayCounts {
  const byGrade = Object.fromEntries(GRADES.map((g) => [g, { total: 0, passed: 0 }])) as ReplayCounts["byGrade"];
  const ruleFailures = Object.fromEntries(RULES.map((r) => [r, 0])) as ReplayCounts["ruleFailures"];
  let passedMultiCited = 0;
  for (const it of items) {
    const failed = summaryRuleFailures(it.sentence, { question: it.question, quoted: it.evidence, titles: it.titles, sources });
    byGrade[it.grade].total += 1;
    for (const r of failed) ruleFailures[r] += 1;
    if (failed.length === 0) {
      byGrade[it.grade].passed += 1;
      if (new Set(it.sentence.sentenceIds).size >= 2) passedMultiCited += 1;
    }
  }
  return { byGrade, ruleFailures, passedMultiCited };
}

export function replay(items: ReplayItem[]): ReplayReport {
  const asWritten = count(items, "cited-title-question");
  const unsupportedPassed = asWritten.byGrade.U.passed;
  const supportedPassed = asWritten.byGrade.S.passed;
  return {
    total: items.length,
    asWritten,
    v1: count(items, "cited"),
    gate: {
      pass: unsupportedPassed <= REPLAY_MAX_UNSUPPORTED_PASSED && supportedPassed >= REPLAY_MIN_SUPPORTED_PASSED,
      unsupportedPassed,
      supportedPassed,
    },
  };
}

function block(name: string, c: ReplayCounts): string[] {
  const g = (k: ReplayGrade) => `${c.byGrade[k].passed} of ${c.byGrade[k].total}`;
  return [
    `${name}:`,
    `  passed: supported ${g("S")}, unsupported ${g("U")}, off the question ${g("O")}, no finding or citation ${g("G")}`,
    `  sentences failing each rule: ${RULES.map((r) => `rule ${r} ${c.ruleFailures[r]}`).join(", ")}`,
    `  passing sentences citing two or more sentences: ${c.passedMultiCited}`,
  ];
}

/** The printed report: counts only. */
export function formatReplay(r: ReplayReport): string {
  return [
    `Replayed ${r.total} graded summary sentences (SPEC-032 D1).`,
    ...block("Rule 4 as written (cited sentence, title or question)", r.asWritten),
    ...block("Variant V1 (rule 4: cited sentences only; reported, not gating)", r.v1),
    `Gate (D1): ${r.gate.pass ? "PASS" : "FAIL"} - unsupported passed ${r.gate.unsupportedPassed} (must be ${REPLAY_MAX_UNSUPPORTED_PASSED}), ` +
      `supported passed ${r.gate.supportedPassed} (must be at least ${REPLAY_MIN_SUPPORTED_PASSED}).`,
  ].join("\n");
}

function fail(i: number, field: string): never {
  // Index and field name only: never the item's text.
  throw new Error(`replay item ${i}: invalid or missing ${field}`);
}

const isStr = (v: unknown): v is string => typeof v === "string";

/** Validate the replay file's shape: a list of `ReplayItem`. */
export function parseReplayItems(data: unknown): ReplayItem[] {
  if (!Array.isArray(data)) throw new Error("replay file: expected a list of items");
  return data.map((raw, i) => {
    const o = (raw ?? {}) as Record<string, unknown>;
    if (!isStr(o.questionId)) fail(i, "questionId");
    if (!isStr(o.model)) fail(i, "model");
    if (!isStr(o.question)) fail(i, "question");
    if (!GRADES.includes(o.grade as ReplayGrade)) fail(i, "grade");
    const s = o.sentence as Record<string, unknown> | undefined;
    if (!s || !isStr(s.text) || !Array.isArray(s.sentenceIds) || !s.sentenceIds.every(isStr)) fail(i, "sentence");
    if (!Array.isArray(o.evidence)) fail(i, "evidence");
    const evidence = (o.evidence as unknown[]).map((e) => {
      const x = (e ?? {}) as Record<string, unknown>;
      if (!isStr(x.id) || !isStr(x.pmid) || !isStr(x.text) || !(x.section === null || isStr(x.section))) fail(i, "evidence");
      return { id: x.id, pmid: x.pmid, section: x.section as string | null, text: x.text } as EvidenceSentence;
    });
    const titles = (o.titles ?? {}) as Record<string, unknown>;
    if (typeof titles !== "object" || Array.isArray(titles) || !Object.values(titles).every(isStr)) fail(i, "titles");
    return {
      questionId: o.questionId as string,
      model: o.model as string,
      question: o.question as string,
      evidence,
      titles: titles as Record<string, string>,
      sentence: { text: s!.text as string, sentenceIds: s!.sentenceIds as string[] },
      grade: o.grade as ReplayGrade,
    };
  });
}
