import { createHash } from "node:crypto";

/**
 * M1 scoring (SPEC-001 §6). Pure functions: no network, no files, no clock.
 *
 * The inputs are Max's own gold data: questions, relevance ratings and metric labels. Every file holds
 * ids, PMIDs and values only, never article text. The result builders below keep it that way by copying
 * named fields, never whole objects.
 */

/** SPEC-001 §6, Search (M1): all 10 questions return results and at least 8 have a relevant paper in the top 5. */
export const SEARCH_THRESHOLD = { questions: 10, hits: 8, top: 5 } as const;
/** SPEC-001 §6, Metrics (M1): 30 abstracts; precision at least 19/20 (0.95); recall at least 7/10 (0.70). Fractions avoid float error. */
export const METRICS_THRESHOLD = { abstracts: 30, precision: [19, 20], recall: [7, 10] } as const;

/** The metric kinds the app extracts (web/lib/evidence/metrics.ts). */
export const METRIC_KINDS = ["auc", "or", "hr", "rr", "n", "follow_up"] as const;
const UNITS = ["days", "months", "years"] as const;
/** Values are compared as numbers; this is the most float noise tolerated (see valuesEqual). */
const VALUE_TOLERANCE = 1e-9;

/** Max's file is unusable (bad shape, blank field, repeated entry). The run stops with exit code 3. */
export class ScoreInputError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ScoreInputError";
  }
}

export interface Question {
  id: string;
  question: string;
}
export interface Rating {
  questionId: string;
  pmid: string;
  rating: 0 | 1 | 2;
}
export interface MetricValue {
  kind: string;
  value: number;
  unit: string | null;
}
export interface Label {
  pmid: string;
  metrics: MetricValue[];
}
export interface FoundMetric extends MetricValue {
  pmid: string;
}
/** What one question's live search gave: the status, the PubMed query used, and the PMIDs in the order the app shows them. */
export interface SearchRun {
  questionId: string;
  status: "ok" | "stopped" | "error";
  query: string;
  pmids: string[];
}

export interface SearchScore {
  /** Questions in the run. */
  total: number;
  /** Questions whose search gave at least one paper. */
  returned: number;
  /** Questions whose search stopped or failed. */
  failed: number;
  /** Questions with a paper rated 1 or 2 in the top 5. */
  hitAt5: number;
  /** Top-5 papers that have no rating yet. */
  unrated: { questionId: string; pmid: string }[];
  /** False while a top-5 paper is unrated. */
  complete: boolean;
  pass: boolean;
  reasons: string[];
}

export interface MetricsScore {
  /** correct / found, or null when nothing was found. */
  precision: number | null;
  /** correct / labelled, or null when nothing is labelled. */
  recall: number | null;
  correct: number;
  /** Values the app showed for the labelled papers. */
  found: number;
  /** Values Max labelled. */
  labelled: number;
  /** Labelled papers (including those with no metrics). */
  papers: number;
  /** Values shown for papers that are not labelled: not scored. */
  ignored: number;
  wrongShown: FoundMetric[];
  missed: Label[];
  complete: boolean;
  pass: boolean;
  reasons: string[];
}

const PMID = /^\d{1,9}$/;
const isObject = (x: unknown): x is Record<string, unknown> => typeof x === "object" && x !== null && !Array.isArray(x);

/**
 * Two values are equal when they are the same number, allowing 1e-9 of float noise (0.1 + 0.2 is 0.3).
 * Both sides come from decimal text with at most a few digits, so a real difference in a digit is far larger.
 */
export function valuesEqual(a: number, b: number): boolean {
  return Number.isFinite(a) && Number.isFinite(b) && Math.abs(a - b) <= VALUE_TOLERANCE;
}

// ---------------------------------------------------------------- parsers

export function parseQuestions(x: unknown): Question[] {
  if (!Array.isArray(x)) throw new ScoreInputError("questions file must be a list of { id, question }");
  if (x.length !== SEARCH_THRESHOLD.questions) {
    throw new ScoreInputError(`the question set must be exactly ${SEARCH_THRESHOLD.questions} questions (SPEC-001 §6); found ${x.length}`);
  }
  const seen = new Set<string>();
  return x.map((q, i) => {
    if (!isObject(q) || typeof q.id !== "string" || !q.id.trim()) {
      throw new ScoreInputError(`question ${i + 1}: id is missing`);
    }
    if (typeof q.question !== "string" || !q.question.trim()) {
      throw new ScoreInputError(`${q.id}: the question is blank`);
    }
    if (seen.has(q.id)) throw new ScoreInputError(`${q.id}: id appears twice`);
    seen.add(q.id);
    return { id: q.id, question: q.question };
  });
}

export function parseRatings(x: unknown): Rating[] {
  if (!Array.isArray(x)) throw new ScoreInputError("relevance file must be a list of { questionId, pmid, rating }");
  return x.map((r, i) => {
    if (!isObject(r) || typeof r.questionId !== "string" || !r.questionId) {
      throw new ScoreInputError(`rating ${i + 1}: questionId is missing`);
    }
    if (typeof r.pmid !== "string" || !PMID.test(r.pmid)) {
      throw new ScoreInputError(`rating ${i + 1} (${r.questionId}): pmid must be digits`);
    }
    if (r.rating !== 0 && r.rating !== 1 && r.rating !== 2) {
      throw new ScoreInputError(`rating ${i + 1} (${r.questionId}): rating must be 0, 1 or 2`);
    }
    return { questionId: r.questionId, pmid: r.pmid, rating: r.rating };
  });
}

export function parseLabels(x: unknown): Label[] {
  if (!Array.isArray(x)) throw new ScoreInputError("labels file must be a list of { pmid, metrics }");
  const seen = new Set<string>();
  return x.map((l, i) => {
    if (!isObject(l) || typeof l.pmid !== "string" || !PMID.test(l.pmid)) {
      throw new ScoreInputError(`label ${i + 1}: PMID is blank or not digits`);
    }
    if (seen.has(l.pmid)) throw new ScoreInputError(`label ${i + 1}: PMID ${l.pmid} appears twice; each abstract is labelled once`);
    seen.add(l.pmid);
    if (!Array.isArray(l.metrics)) throw new ScoreInputError(`${l.pmid}: metrics must be a list`);
    const metrics = l.metrics.map((m: unknown, j: number): MetricValue => {
      const at = `${l.pmid as string} metric ${j + 1}`;
      if (!isObject(m)) throw new ScoreInputError(`${at}: must be { kind, value, unit }`);
      if (typeof m.kind !== "string" || !(METRIC_KINDS as readonly string[]).includes(m.kind)) {
        throw new ScoreInputError(`${at}: kind must be one of ${METRIC_KINDS.join(", ")}`);
      }
      if (typeof m.value !== "number" || !Number.isFinite(m.value)) throw new ScoreInputError(`${at}: value must be a number`);
      if (m.unit !== null && !(UNITS as readonly unknown[]).includes(m.unit)) {
        throw new ScoreInputError(`${at}: unit must be null, days, months or years`);
      }
      return { kind: m.kind, value: m.value, unit: m.unit as string | null };
    });
    return { pmid: l.pmid, metrics };
  });
}

function parseRuns(x: unknown): SearchRun[] {
  if (!Array.isArray(x)) throw new ScoreInputError("saved results: runs must be a list");
  return x.map((r, i) => {
    if (
      !isObject(r) ||
      typeof r.questionId !== "string" ||
      !["ok", "stopped", "error"].includes(r.status as string) ||
      typeof r.query !== "string" ||
      !Array.isArray(r.pmids) ||
      !r.pmids.every((p) => typeof p === "string" && PMID.test(p))
    ) {
      throw new ScoreInputError(`saved results: run ${i + 1} is not { questionId, status, query, pmids }`);
    }
    return { questionId: r.questionId, status: r.status as SearchRun["status"], query: r.query, pmids: r.pmids as string[] };
  });
}

/** Identifies a question set without storing it: the ids and one SHA-256 over the ids and trimmed texts. */
export interface QuestionSet {
  ids: string[];
  fingerprint: string;
}

/** Order does not matter; any change to an id or to a question's text changes the fingerprint. */
export function fingerprintQuestions(questions: Question[]): QuestionSet {
  const sorted = [...questions].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  const canonical = JSON.stringify(sorted.map((q) => [q.id, q.question.trim()]));
  return { ids: sorted.map((q) => q.id), fingerprint: createHash("sha256").update(canonical).digest("hex") };
}

/** Read the file a first `score:search` run saved, so a later run can re-score the same PMIDs. */
export function parseSavedSearch(x: unknown): { runs: SearchRun[]; questionSet: QuestionSet } {
  if (!isObject(x) || x.script !== "score-search") {
    throw new ScoreInputError("this is not a score-search results file");
  }
  const runs = parseRuns(x.runs);
  if (runs.length !== SEARCH_THRESHOLD.questions) {
    throw new ScoreInputError(`the saved run must have exactly ${SEARCH_THRESHOLD.questions} questions; found ${runs.length}`);
  }
  const qs = x.questionSet;
  if (
    !isObject(qs) ||
    typeof qs.fingerprint !== "string" ||
    !/^[0-9a-f]{64}$/.test(qs.fingerprint) ||
    !Array.isArray(qs.ids) ||
    !qs.ids.every((i) => typeof i === "string")
  ) {
    throw new ScoreInputError("the saved file has no question set fingerprint; run score:search again");
  }
  return { runs, questionSet: { ids: qs.ids as string[], fingerprint: qs.fingerprint } };
}

// ---------------------------------------------------------------- scoring

/** Search score (SPEC-001 §6). Not a pass unless there are 10 questions, all return, 8 hit, and no top-5 paper is unrated. */
export function scoreSearch(runs: SearchRun[], ratings: Rating[]): SearchScore {
  const ids = new Set<string>();
  for (const r of runs) {
    if (ids.has(r.questionId)) throw new ScoreInputError(`${r.questionId}: the run has this question twice`);
    ids.add(r.questionId);
  }
  const rated = new Map<string, number>();
  for (const g of ratings) {
    const key = `${g.questionId} ${g.pmid}`;
    const before = rated.get(key);
    if (before !== undefined && before !== g.rating) {
      throw new ScoreInputError(`${g.questionId} ${g.pmid}: rated both ${before} and ${g.rating}`);
    }
    rated.set(key, g.rating);
  }

  let returned = 0;
  let failed = 0;
  let hitAt5 = 0;
  const unrated: SearchScore["unrated"] = [];
  for (const run of runs) {
    if (run.status !== "ok") failed++;
    if (run.status === "ok" && run.pmids.length > 0) returned++;
    let hit = false;
    for (const pmid of run.pmids.slice(0, SEARCH_THRESHOLD.top)) {
      const rating = rated.get(`${run.questionId} ${pmid}`);
      if (rating === undefined) unrated.push({ questionId: run.questionId, pmid });
      else if (rating >= 1) hit = true;
    }
    if (hit) hitAt5++;
  }

  const total = runs.length;
  const reasons: string[] = [];
  if (total !== SEARCH_THRESHOLD.questions) reasons.push(`${total} questions; the threshold is for exactly ${SEARCH_THRESHOLD.questions}`);
  if (returned < total) reasons.push(`${total - returned} of ${total} questions returned no results (${failed} stopped or failed)`);
  if (unrated.length > 0) reasons.push(`${unrated.length} top-5 papers are not rated yet`);
  if (hitAt5 < SEARCH_THRESHOLD.hits) reasons.push(`${hitAt5} questions have a relevant paper in the top 5; at least ${SEARCH_THRESHOLD.hits} are needed`);
  const complete = unrated.length === 0;
  return { total, returned, failed, hitAt5, unrated, complete, pass: reasons.length === 0, reasons };
}

/**
 * Metrics score (SPEC-001 §6). A shown value matches a label only when the PMID, kind, value and unit
 * all agree, and a label matches at most one shown value, so a value shown twice is correct once.
 * Values for papers that are not labelled are not scored.
 */
export function scoreMetrics(found: FoundMetric[], labels: Label[]): MetricsScore {
  const byPmid = new Map<string, Label>();
  for (const l of labels) {
    if (byPmid.has(l.pmid)) throw new ScoreInputError(`PMID ${l.pmid} is labelled twice`);
    byPmid.set(l.pmid, l);
  }
  // Labels still free to match, per paper.
  const open = new Map<string, MetricValue[]>([...byPmid].map(([p, l]) => [p, [...l.metrics]]));
  let correct = 0;
  let shown = 0;
  let ignored = 0;
  const wrongShown: FoundMetric[] = [];
  for (const f of found) {
    const free = open.get(f.pmid);
    if (!free) {
      ignored++;
      continue;
    }
    shown++;
    const at = free.findIndex((m) => m.kind === f.kind && m.unit === f.unit && valuesEqual(m.value, f.value));
    if (at >= 0) {
      free.splice(at, 1);
      correct++;
    } else {
      wrongShown.push({ pmid: f.pmid, kind: f.kind, value: f.value, unit: f.unit });
    }
  }
  const labelled = labels.reduce((n, l) => n + l.metrics.length, 0);
  const missed = [...open]
    .filter(([, free]) => free.length > 0)
    .map(([pmid, free]): Label => ({ pmid, metrics: free }));

  const precision = shown === 0 ? null : correct / shown;
  const recall = labelled === 0 ? null : correct / labelled;
  const [pn, pd] = METRICS_THRESHOLD.precision;
  const [rn, rd] = METRICS_THRESHOLD.recall;
  const papers = labels.length;
  const reasons: string[] = [];
  if (papers < METRICS_THRESHOLD.abstracts) reasons.push(`only ${papers} labelled abstracts; the threshold needs ${METRICS_THRESHOLD.abstracts}`);
  if (precision === null) reasons.push("the app found no values, so precision is undefined");
  else if (correct * pd < shown * pn) reasons.push(`precision ${precision.toFixed(3)} is below ${pn / pd}`);
  if (recall === null) reasons.push("no values are labelled, so recall is undefined");
  else if (correct * rd < labelled * rn) reasons.push(`recall ${recall.toFixed(3)} is below ${rn / rd}`);
  return {
    precision,
    recall,
    correct,
    found: shown,
    labelled,
    papers,
    ignored,
    wrongShown,
    missed,
    complete: papers >= METRICS_THRESHOLD.abstracts,
    pass: reasons.length === 0,
    reasons,
  };
}

// ---------------------------------------------------------------- result files

/** The file `score:search` saves: date, query, PMIDs and scores. Fields are copied by name, so no article text can ride along. */
export function buildSearchResult(input: {
  date: string;
  /** The saved file this run re-scored, or null for a live run. */
  source: string | null;
  questionSet: QuestionSet;
  runs: SearchRun[];
  score: SearchScore;
}): Record<string, unknown> {
  const { score } = input;
  return {
    script: "score-search",
    date: input.date,
    source: input.source,
    questionSet: { ids: [...input.questionSet.ids], fingerprint: input.questionSet.fingerprint },
    threshold: { ...SEARCH_THRESHOLD },
    runs: input.runs.map((r) => ({ questionId: r.questionId, status: r.status, query: r.query, pmids: [...r.pmids] })),
    score: {
      total: score.total,
      returned: score.returned,
      failed: score.failed,
      hitAt5: score.hitAt5,
      unrated: score.unrated.map((u) => ({ questionId: u.questionId, pmid: u.pmid })),
      complete: score.complete,
      pass: score.pass,
      reasons: [...score.reasons],
    },
  };
}

/** The file `score:metrics` saves: date, PMIDs, the values shown (kind, value, unit) and scores. */
export function buildMetricsResult(input: {
  date: string;
  found: FoundMetric[];
  score: MetricsScore;
  missingPmids: string[];
}): Record<string, unknown> {
  const { score } = input;
  const pick = (m: MetricValue & { pmid?: string }) => ({ kind: m.kind, value: m.value, unit: m.unit });
  return {
    script: "score-metrics",
    date: input.date,
    threshold: { abstracts: METRICS_THRESHOLD.abstracts, precision: 0.95, recall: 0.7 },
    missingPmids: [...input.missingPmids],
    found: input.found.map((f) => ({ pmid: f.pmid, ...pick(f) })),
    score: {
      precision: score.precision,
      recall: score.recall,
      correct: score.correct,
      found: score.found,
      labelled: score.labelled,
      papers: score.papers,
      ignored: score.ignored,
      wrongShown: score.wrongShown.map((f) => ({ pmid: f.pmid, ...pick(f) })),
      missed: score.missed.map((l) => ({ pmid: l.pmid, metrics: l.metrics.map(pick) })),
      complete: score.complete,
      pass: score.pass,
      reasons: [...score.reasons],
    },
  };
}
