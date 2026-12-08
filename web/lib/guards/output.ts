import { uni } from "./uni";
import { scanIdentifiers } from "./input";

// Ported from PaperGraph guards.py _ADVICE. One named code per alternative.
const ADVICE: readonly (readonly [string, RegExp])[] = [
  ["advice:you_should", uni(String.raw`\b(you|she|he|they|we|the\s+patient)\s+should\b`, "i")],
  ["advice:consider", uni(String.raw`\bconsider\s+(starting|adding|stopping|switching)\b`, "i")],
  ["advice:recommend", uni(String.raw`\brecommend\w*\b`, "i")],
  ["advice:should_start", uni(String.raw`\bshould\s+(start|receive|get|undergo)\b`, "i")],
];

export interface OutputResult {
  ok: boolean;
  reasons: string[];
}

/** Withhold an answer that carries an identifier pattern or advice wording. Reasons are codes, never the matched text. */
export function checkOutput(text: string): OutputResult {
  const reasons = new Set<string>();
  for (const f of scanIdentifiers(text)) reasons.add(`phi:${f.kind}`);
  for (const [code, pattern] of ADVICE) if (pattern.test(text)) reasons.add(code);
  return { ok: reasons.size === 0, reasons: [...reasons].sort() };
}
