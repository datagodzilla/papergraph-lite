// M3 Task 5 (T-030): the blind rating sheet and the MedCPT score, as pure functions. SPEC-001 §6 MedCPT row: nDCG@10
// from Max's 0 to 2 ratings at least 0.05 above PubMed's order, and ranking 50 papers in a median of at most 15 s after
// the model loads. SPEC-025 D7 (copy check), D8 (blind sheet), A3 (a question that fell back counts as PubMed's order).
// Node-only scripts (scripts/rank-sheet.ts, scripts/score-rank.ts) wrap these; the site never imports this file.
import path from "node:path";

import { RERANK_TOP } from "@/lib/config";
import { ndcgAt } from "@/lib/rank/ndcg";
import { ScoreInputError } from "@/lib/scoring";

/** SPEC-001 §6: MedCPT's mean nDCG@10 must be at least this much above PubMed's. */
export const NDCG_MARGIN = 0.05;
/** SPEC-001 §6: the median time to rank 50 papers, after the model loads, at most this. */
export const SPEED_MEDIAN_MS = 15_000;
/** D8: each order's top this-many papers are rated and scored. */
export const RATED_TOP = 10;
/** D8: the fixed shuffle seed, so the sheet is the same on every run. */
export const SHEET_SEED = "SPEC-025 D8";

const TOLERANCE = 1e-9;
const STATUSES = ["ok", "fallback", "malformed", "search_failed"] as const;
type RunStatus = (typeof STATUSES)[number];

export interface RankRunEntry {
  questionId: string;
  status: RunStatus;
  pubmedTop: string[];
  medcptOrder: string[];
  rankMs: number | null;
}
export interface RankRun {
  date: string;
  copyPass: boolean;
  rankTimeoutS: number | null;
  runs: RankRunEntry[];
}
export interface RankRating {
  questionId: string;
  pmid: string;
  /** null: a row of the filled-in template that Max hasn't rated yet. */
  rating: 0 | 1 | 2 | null;
}
export interface QuestionScore {
  questionId: string;
  papers: number;
  /** SPEC-025 A3: MedCPT fell back, so its top 10 is PubMed's. */
  fellBack: boolean;
  /** null while any of this question's listed papers is unrated, or its search failed. */
  ndcgPubmed: number | null;
  ndcgMedcpt: number | null;
}
export type Verdict = "PASS" | "FAIL" | "INCOMPLETE";
export interface RankScore {
  perQuestion: QuestionScore[];
  /** Means over the questions with every listed paper rated (questionsScored of them). */
  meanPubmed: number;
  meanMedcpt: number;
  difference: number;
  questionsScored: number;
  /** Median scoring time of the questions that ranked RERANK_TOP papers; null if none did. */
  medianMs50: number | null;
  /** Median scoring time of every question MedCPT ranked, for reference. */
  medianMsAll: number | null;
  papersPerQuestion: number[];
  copyPass: boolean;
  unrated: { questionId: string; pmid: string }[];
  searchFailed: string[];
  malformed: string[];
  verdict: Verdict;
  reasons: string[];
}

const isObject = (x: unknown): x is Record<string, unknown> => typeof x === "object" && x !== null && !Array.isArray(x);
const isStringList = (x: unknown): x is string[] => Array.isArray(x) && x.every((s) => typeof s === "string");

/** Reads a `rank-run` file (eval/schema.md). Throws ScoreInputError on a shape the score can't trust. */
export function parseRankRun(x: unknown): RankRun {
  if (!isObject(x) || x.spec !== "SPEC-025") throw new ScoreInputError("not a SPEC-025 rank-run file");
  if (!isObject(x.copyCheck) || typeof x.copyCheck.pass !== "boolean") throw new ScoreInputError("rank-run file: copyCheck.pass is missing");
  if (!Array.isArray(x.runs) || x.runs.length === 0) throw new ScoreInputError("rank-run file: runs is missing or empty");
  const seen = new Set<string>();
  const runs = x.runs.map((r, i): RankRunEntry => {
    if (!isObject(r) || typeof r.questionId !== "string" || !r.questionId) throw new ScoreInputError(`run ${i + 1}: questionId is missing`);
    if (seen.has(r.questionId)) throw new ScoreInputError(`${r.questionId}: appears twice in the run file`);
    seen.add(r.questionId);
    if (!STATUSES.includes(r.status as RunStatus)) throw new ScoreInputError(`${r.questionId}: unknown status`);
    if (!isStringList(r.pubmedTop) || !isStringList(r.medcptOrder)) throw new ScoreInputError(`${r.questionId}: pubmedTop and medcptOrder must be PMID lists`);
    if (r.rankMs !== null && (typeof r.rankMs !== "number" || !Number.isFinite(r.rankMs))) throw new ScoreInputError(`${r.questionId}: rankMs must be a number or null`);
    return { questionId: r.questionId, status: r.status as RunStatus, pubmedTop: r.pubmedTop, medcptOrder: r.medcptOrder, rankMs: r.rankMs as number | null };
  });
  return {
    date: typeof x.date === "string" ? x.date : "",
    copyPass: x.copyCheck.pass,
    rankTimeoutS: typeof x.rankTimeoutS === "number" ? x.rankTimeoutS : null,
    runs,
  };
}

/** Reads the blind ratings (eval/rank_relevance.json, or the filled-in template). A pair rated twice differently is invalid. */
export function parseRankRatings(x: unknown): RankRating[] {
  if (!Array.isArray(x)) throw new ScoreInputError("ratings must be a list of { questionId, pmid, rating }");
  const byPair = new Map<string, RankRating["rating"]>();
  const out: RankRating[] = [];
  x.forEach((r, i) => {
    if (!isObject(r) || typeof r.questionId !== "string" || !r.questionId) throw new ScoreInputError(`rating ${i + 1}: questionId is missing`);
    if (typeof r.pmid !== "string" || !/^\d+$/.test(r.pmid)) throw new ScoreInputError(`rating ${i + 1} (${r.questionId}): pmid must be digits`);
    if (r.rating !== 0 && r.rating !== 1 && r.rating !== 2 && r.rating !== null) {
      throw new ScoreInputError(`rating ${i + 1} (${r.questionId}): rating must be 0, 1, 2 or null`);
    }
    const key = `${r.questionId}|${r.pmid}`;
    if (byPair.has(key)) {
      if (byPair.get(key) !== r.rating) throw new ScoreInputError(`${r.questionId} ${r.pmid}: rated twice with different ratings`);
      return;
    }
    byPair.set(key, r.rating);
    out.push({ questionId: r.questionId, pmid: r.pmid, rating: r.rating });
  });
  return out;
}

/** The top 10 MedCPT showed; PubMed's when it fell back (SPEC-025 A3). */
function medcptTop(r: RankRunEntry): string[] {
  return (r.status === "ok" ? r.medcptOrder : r.pubmedTop).slice(0, RATED_TOP);
}

function median(xs: number[]): number | null {
  if (xs.length === 0) return null;
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

/**
 * The verdict from the four facts the threshold needs. Failures (copy check, speed, nDCG margin) are listed first;
 * anything still missing (unrated papers, no 50-paper timing) makes the result INCOMPLETE, so it is never final early.
 */
export function rankVerdict(input: { complete: boolean; difference: number; medianMs50: number | null; copyPass: boolean }): {
  verdict: Verdict;
  reasons: string[];
} {
  const failures: string[] = [];
  if (!input.copyPass) failures.push("copy-check");
  if (input.medianMs50 !== null && input.medianMs50 > SPEED_MEDIAN_MS) failures.push("speed");
  if (input.complete && input.difference < NDCG_MARGIN - TOLERANCE) failures.push("ndcg");
  const missing: string[] = [];
  if (!input.complete) missing.push("unrated");
  if (input.medianMs50 === null) missing.push("speed-not-measured");
  const reasons = [...failures, ...missing];
  if (missing.length) return { verdict: "INCOMPLETE", reasons };
  return { verdict: failures.length ? "FAIL" : "PASS", reasons };
}

/**
 * Scores MedCPT's order against PubMed's on Max's blind ratings. nDCG@10's ideal comes from every rated paper listed for
 * the question (both top 10s), so neither order is judged only against its own papers.
 */
export function scoreRank(run: RankRun, ratings: RankRating[]): RankScore {
  const rating = new Map(ratings.map((r) => [`${r.questionId}|${r.pmid}`, r.rating]));
  const unrated: { questionId: string; pmid: string }[] = [];
  const searchFailed: string[] = [];
  const malformed: string[] = [];
  const perQuestion = run.runs.map((r): QuestionScore => {
    const base = { questionId: r.questionId, papers: r.pubmedTop.length, fellBack: r.status === "fallback" };
    if (r.status === "search_failed") {
      searchFailed.push(r.questionId);
      return { ...base, ndcgPubmed: null, ndcgMedcpt: null };
    }
    if (r.status === "malformed") {
      malformed.push(r.questionId);
      return { ...base, ndcgPubmed: null, ndcgMedcpt: null };
    }
    const pub = r.pubmedTop.slice(0, RATED_TOP);
    const med = medcptTop(r);
    const pool = [...new Set([...pub, ...med])];
    const missing = pool.filter((p) => (rating.get(`${r.questionId}|${p}`) ?? null) === null);
    for (const pmid of missing) unrated.push({ questionId: r.questionId, pmid });
    if (missing.length) return { ...base, ndcgPubmed: null, ndcgMedcpt: null };
    const gain = (p: string) => rating.get(`${r.questionId}|${p}`) as number;
    // The shown top 10 first, then the rest of the pool: ndcgAt scores the first 10 against the whole pool's ideal.
    const score = (top: string[]) => ndcgAt([...top, ...pool.filter((p) => !top.includes(p))].map(gain), RATED_TOP);
    return { ...base, ndcgPubmed: score(pub), ndcgMedcpt: score(med) };
  });
  const scored = perQuestion.filter((q) => q.ndcgPubmed !== null && q.ndcgMedcpt !== null);
  const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
  const meanPubmed = mean(scored.map((q) => q.ndcgPubmed as number));
  const meanMedcpt = mean(scored.map((q) => q.ndcgMedcpt as number));
  const ranked = run.runs.filter((r) => r.status === "ok" && r.rankMs !== null);
  const medianMs50 = median(ranked.filter((r) => r.medcptOrder.length === RERANK_TOP).map((r) => r.rankMs as number));
  const medianMsAll = median(ranked.map((r) => r.rankMs as number));
  const complete = unrated.length === 0 && searchFailed.length === 0 && malformed.length === 0;
  const difference = meanMedcpt - meanPubmed;
  return {
    perQuestion,
    meanPubmed,
    meanMedcpt,
    difference,
    questionsScored: scored.length,
    medianMs50,
    medianMsAll,
    papersPerQuestion: run.runs.map((r) => r.pubmedTop.length),
    copyPass: run.copyPass,
    unrated,
    searchFailed,
    malformed,
    ...rankVerdict({ complete, difference, medianMs50, copyPass: run.copyPass }),
  };
}

/** A 32-bit seed from a string (xmur3), then a small PRNG (mulberry32): the same seed gives the same shuffle. */
function seeded(text: string): () => number {
  let h = 1779033703 ^ text.length;
  for (let i = 0; i < text.length; i++) {
    h = Math.imul(h ^ text.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  let a = h >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * D8: for each question, the union of both orders' top 10, sorted (so neither order's sequence survives) and then
 * shuffled with SHEET_SEED. Rows carry only the question and the PMID: no rank, order or score.
 */
export function buildSheet(
  run: RankRun,
  alreadyRated: ReadonlyArray<{ questionId: string; pmid: string }> = [],
): { questionId: string; pmid: string }[] {
  const rated = new Set(alreadyRated.map((x) => `${x.questionId}|${x.pmid}`));
  return run.runs.flatMap((r) => {
    if (r.status === "search_failed") return [];
    const pool = [...new Set([...r.pubmedTop.slice(0, RATED_TOP), ...medcptTop(r)])].sort();
    const rand = seeded(`${SHEET_SEED}:${r.questionId}`);
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    // Shuffle the full union first, then drop the rated pairs, so a pair's place doesn't depend on what was rated (SPEC-027 D5).
    return pool.filter((pmid) => !rated.has(`${r.questionId}|${pmid}`)).map((pmid) => ({ questionId: r.questionId, pmid }));
  });
}

/**
 * SPEC-027 D5: `existing` followed by `added`. A pair already rated 0, 1 or 2, or repeated in `added`, is invalid input.
 * A pair whose existing rating is null (not rated yet) is filled in place by its new rating.
 */
export function mergeRatings(existing: RankRating[], added: RankRating[]): RankRating[] {
  const rated = new Set(existing.filter((r) => r.rating !== null).map((r) => `${r.questionId}|${r.pmid}`));
  const nullAt = new Map<string, number>();
  existing.forEach((r, i) => {
    if (r.rating === null) nullAt.set(`${r.questionId}|${r.pmid}`, i);
  });
  const out = [...existing];
  const seen = new Set<string>();
  for (const r of added) {
    const key = `${r.questionId}|${r.pmid}`;
    if (rated.has(key) || seen.has(key) || r.rating === null) {
      throw new ScoreInputError(`${r.questionId} ${r.pmid}: already rated, listed twice, or not rated yet`);
    }
    seen.add(key);
    const at = nullAt.get(key);
    if (at === undefined) out.push(r);
    else out[at] = r;
  }
  return out;
}

/** The sheet shows abstract text, so it is never written inside the (public) repository. Null when the folder is fine. */
export function sheetOutDirProblem(outDir: string, repoRoot: string): string | null {
  const dir = path.resolve(outDir);
  const repo = path.resolve(repoRoot);
  if (dir === repo || dir.startsWith(repo + path.sep)) {
    return `${outDir} is inside the repository; the sheet shows abstract text (SPEC-025 D8), so write it to the session scratchpad`;
  }
  return null;
}
