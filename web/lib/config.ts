// Settings shared by the whole site. Budgets are SPEC-001 §5 and change only through a decision spec.

/** Outside origins the site may contact. Its own origin is allowed separately ('self'). */
export const ALLOWED_ORIGINS: readonly string[] = [
  "https://eutils.ncbi.nlm.nih.gov",
  "https://icite.od.nih.gov",
];

export const RETMAX = 100;
export const MAX_QUERY_TRIES = 3;
export const ANSWER_PAPERS = 8;
export const MAX_ANSWER_SENTENCES = 8;
export const MAX_SYNTH_ATTEMPTS = 2;
export const RECURSION_LIMIT = 30;
export const MIN_RESULTS = 10;
export const RERANK_TOP = 50;
export const SENTENCES_PER_PAPER = 3;
export const MAX_ANSWER_TOKENS = 1500;
/** Covers all synthesis attempts together; starts after the model has loaded. */
export const ANSWER_TIMEOUT_S = 90;
export const RATE_PER_SECOND = 3;
