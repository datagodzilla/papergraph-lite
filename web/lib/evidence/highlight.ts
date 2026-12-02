import { buildQueries } from "@/lib/pubmed/query";
import type { EvidenceSentence } from "@/lib/evidence/sentences";

/** A half-open character range [start, end) in a text. */
export interface Span {
  start: number;
  end: number;
}

/**
 * The terms to highlight: the key terms of the question, then the quoted phrases of PubMed's
 * `querytranslation` (field tags such as `[MeSH Terms]` sit outside the quotes and are dropped).
 * Duplicates are removed ignoring case; the first spelling and the order are kept.
 */
export function highlightTerms(query: string, translation: string): string[] {
  const keyTerms = (buildQueries(query)[0] ?? "").split(" ").filter(Boolean);
  const phrases = Array.from(translation.matchAll(/"([^"]+)"/g), (m) => m[1].trim());
  const seen = new Set<string>();
  const out: string[] = [];
  for (const term of [...keyTerms, ...phrases]) {
    const key = term.toLowerCase();
    if (term && !seen.has(key)) {
      seen.add(key);
      out.push(term);
    }
  }
  return out;
}

function termPattern(term: string): RegExp | null {
  const words = term.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return null;
  const body = words.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("\\s+");
  return new RegExp(`(?<![\\p{L}\\p{N}])${body}(?![\\p{L}\\p{N}])`, "giu");
}

/** Whole-word, case-insensitive spans of every term. Sorted, and overlapping or touching spans are merged. */
export function findSpans(text: string, terms: string[]): Span[] {
  const found: Span[] = [];
  for (const term of terms) {
    const re = termPattern(term);
    if (!re) continue;
    for (const m of text.matchAll(re)) found.push({ start: m.index, end: m.index + m[0].length });
  }
  found.sort((a, b) => a.start - b.start || a.end - b.end);
  const merged: Span[] = [];
  for (const s of found) {
    const last = merged[merged.length - 1];
    if (last && s.start <= last.end) last.end = Math.max(last.end, s.end);
    else merged.push({ ...s });
  }
  return merged;
}

/**
 * The n sentences that match the most different terms, ties in text order.
 * A sentence that matches no term is never returned.
 */
export function topSentences(sentences: EvidenceSentence[], terms: string[], n: number): EvidenceSentence[] {
  const patterns = terms.map(termPattern).filter((p): p is RegExp => p !== null);
  return sentences
    .map((sentence, position) => ({
      sentence,
      position,
      score: patterns.filter((p) => new RegExp(p.source, p.flags).test(sentence.text)).length,
    }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || a.position - b.position)
    .slice(0, Math.max(0, n))
    .map((x) => x.sentence);
}
