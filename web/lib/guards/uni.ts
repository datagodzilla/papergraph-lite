// Python's re module is Unicode-aware for \b, \d and \w; JavaScript's are ASCII-only, even with the u flag.
// `uni` rewrites a Python-style pattern source so the JavaScript regex matches the same strings.
const WORD = String.raw`\p{L}\p{N}_`; // Python \w: letters, numbers, underscore
const BOUNDARY = String.raw`(?:(?<=[${WORD}])(?![${WORD}])|(?<![${WORD}])(?=[${WORD}]))`;

/** Build a Unicode regex from a Python-style source: `\b`, `\w` (outside classes) and `\d` follow Python. */
export function uni(source: string, flags = ""): RegExp {
  const rewritten = source
    .replace(/\\b/g, BOUNDARY)
    .replace(/\\w/g, `[${WORD}]`)
    .replace(/\\d/g, String.raw`\p{Nd}`);
  return new RegExp(rewritten, flags.includes("u") ? flags : `${flags}u`);
}
