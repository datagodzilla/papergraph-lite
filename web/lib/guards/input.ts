import { uni } from "./uni";

/** Where something was found and what kind it was. Never the matched text, so it can't leak into logs. */
export interface InputFinding {
  kind: string;
  start: number;
  end: number;
}

export interface InputResult {
  ok: boolean;
  reason: "empty" | "phi_detected" | null;
  findings: InputFinding[];
}

const MONTHS =
  "Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|" +
  "Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?";

// Global so matchAll can walk every match; each pattern is used only through matchAll.
const PATTERNS: readonly (readonly [string, RegExp])[] = [
  ["mrn", uni(String.raw`\b(?:MRN|medical\s+record\s+(?:number|no\.?|#))\s*[:#]?\s*[A-Z0-9-]+`, "ig")],
  ["ssn", uni(String.raw`\b\d{3}-\d{2}-\d{4}\b`, "g")],
  // [\w.+-] written out: uni() rewrites \w only outside character classes.
  ["email", uni(String.raw`[\p{L}\p{N}_.+-]+@[\p{L}\p{N}_-]+(?:\.[\p{L}\p{N}_-]+)+`, "g")],
  ["phone", uni(String.raw`(?:\(\d{3}\)\s*|\b\d{3}[-.\s])\d{3}[-.\s]\d{4}\b`, "g")],
  ["date", uni(String.raw`\b\d{1,2}/\d{1,2}/\d{2,4}\b|\b\d{4}-\d{2}-\d{2}\b`, "g")],
  ["date", uni(String.raw`\b(?:${MONTHS})\.?\s+\d{1,2},?\s+\d{4}\b`, "ig")],
  ["date", uni(String.raw`\b(?:DOB|date\s+of\s+birth)\b`, "ig")],
];

/** Where identifiers sit in a text: kind and position only, never the matched text. Sorted and de-duplicated. */
export function scanIdentifiers(text: string): InputFinding[] {
  const seen = new Map<string, InputFinding>();
  for (const [kind, pattern] of PATTERNS) {
    for (const m of text.matchAll(pattern)) {
      const start = m.index ?? 0;
      const end = start + m[0].length;
      seen.set(`${kind}:${start}:${end}`, { kind, start, end });
    }
  }
  return [...seen.values()].sort((a, b) => a.start - b.start || a.end - b.end);
}

/** Reject empty requests and requests that carry identifiers. Findings hold kind and position only. */
export function checkInput(text: string): InputResult {
  if (!text || !text.trim()) return { ok: false, reason: "empty", findings: [] };
  const findings = scanIdentifiers(text);
  if (findings.length > 0) return { ok: false, reason: "phi_detected", findings };
  return { ok: true, reason: null, findings: [] };
}
