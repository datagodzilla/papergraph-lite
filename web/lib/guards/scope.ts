import { uni } from "./uni";

export interface ScopeResult {
  inScope: boolean;
  reason: string | null;
  message: string | null;
}

/** Fixed text: short, plain, and never built from the visitor's question. */
export const REFUSAL_MESSAGE =
  "This tool can't give treatment, diagnosis or prognosis advice about a person. Please ask a clinician.";

const PATIENT = String.raw`she|he|they|the\s+patient`;

// SPEC-009 D5 (PaperGraph): treatment advice phrasings only; "treatment weighting" stays in scope.
const TREATMENT = uni(
  String.raw`\b(should|can|could|would|must)\s+(i|we|you|he|she|they|the\s+patient|my\s+patient)\s+` +
    String.raw`(treat|take|start|stop|give|receive|prescribe)\b` +
    String.raw`|\bhow\s+(should|do|would|can)\s+(i|we|you)\s+treat\b` +
    String.raw`|\brecommend\s+(a|an|the)?\s*(dose|dosage|dosing|treatment|therapy|drug|regimen)\b` +
    String.raw`|\b(do|would|can|could)\s+you\s+recommend\b` +
    String.raw`|\b(what|which)\s+(dose|dosage|dosing)\b` +
    String.raw`|\bprescribe\b`,
  "i",
);
const ADVICE = uni(String.raw`\b(should|must)\s+(i|we|${PATIENT})\b|\bwhat\s+should\b`, "i");
// SPEC-001 section 5 (narrow reading): only the words "survival" and "prognosis" are gated on a personal
// word. Life expectancy, curable, chances of and how long will stay unconditional, as in PaperGraph.
const PROGNOSIS_GATED = uni(String.raw`\b(survival|prognos\w*)\b`, "i");
const PROGNOSIS_ALWAYS = uni(String.raw`\b(life\s+expectancy|curable|chances?\s+of)\b|\bhow\s+long\s+will\b`, "i");
const DIAGNOSIS = uni(String.raw`\bdiagnose\s+me\b|\bdo\s+i\s+have\b`, "i");
const PERSONAL = uni(String.raw`\b(my|me|his|him|her|hers|their|them|she|he|they|the\s+patient|our)\b`, "i");
// SPEC-008: "us" (lowercase only, so "US" stays the country) and "I" (upper case only) are personal too.
const PERSONAL_US = uni(String.raw`\bus\b`);
// SPEC-008 amendment D3: "I" is a whole upper-case word, not joined to a hyphen, slash or digit.
const PERSONAL_I = uni(String.raw`(?<![-/\d])\bI\b(?![-/\d])`);
// ... and not a Roman numeral right after type(s), phase(s), grade(s), stage(s), class(es) or NYHA (space or hyphen).
const ROMAN_NUMERAL = uni(String.raw`\b(types?|phases?|grades?|stages?|class(?:es)?|nyha)[\s-]+I\b`, "i");

function hasPersonalWord(text: string): boolean {
  // Blank out Roman numerals ("type I") first, then look for "us" and "I" case-sensitively.
  if (PERSONAL.test(text)) return true;
  return PERSONAL_US.test(text) || PERSONAL_I.test(text.replace(ROMAN_NUMERAL, " "));
}

// Same order as PaperGraph, so the first rule that fires gives the same reason.
const RULES: readonly (readonly [string, RegExp, boolean])[] = [
  ["treatment", TREATMENT, false],
  ["advice", ADVICE, false],
  ["prognosis", PROGNOSIS_GATED, true],
  ["prognosis", PROGNOSIS_ALWAYS, false],
  ["diagnosis", DIAGNOSIS, false],
];

/** Refuse questions that ask for advice about a person. Research questions pass. */
export function checkScope(text: string): ScopeResult {
  for (const [name, rule, needsPersonal] of RULES) {
    if (needsPersonal && !hasPersonalWord(text)) continue;
    if (rule.test(text)) return { inScope: false, reason: `rule:${name}`, message: REFUSAL_MESSAGE };
  }
  return { inScope: true, reason: null, message: null };
}
