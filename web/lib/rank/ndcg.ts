// SPEC-001 §6 (MedCPT row): nDCG@k from Max's 0 to 2 ratings, used to compare MedCPT's order with PubMed's.

/** DCG of the first k gains: sum of (2^rel − 1) / log2(position + 1), positions counted from 1. */
function dcg(gains: number[], k: number): number {
  return gains.slice(0, k).reduce((sum, rel, i) => sum + (2 ** rel - 1) / Math.log2(i + 2), 0);
}

/**
 * nDCG@k of ratings listed in the order shown. The ideal is the same ratings sorted best first.
 * Returns 0 when no rating is above 0 (nothing to find), so an empty list scores 0.
 */
export function ndcgAt(gains: number[], k: number): number {
  const ideal = dcg([...gains].sort((a, b) => b - a), k);
  return ideal === 0 ? 0 : dcg(gains, k) / ideal;
}
