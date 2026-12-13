import fs from "node:fs";
import path from "node:path";
import { findAddedCommit, findAddedCommits, repoPathOf } from "./git";
import type { AdminRow, GitExec, Kind, KindSection, Verdict } from "./types";

const MAX_ROWS = 10;

const PREFIXES: Record<Kind, string> = {
  search: "score-search-",
  rank: "score-rank-",
  metrics: "score-metrics-",
  answers: "answers-summary-",
};

type Json = Record<string, unknown>;

/** Throws an error that names the file by its base name only. */
function bad(file: string, why: string): never {
  throw new Error(`${file}: ${why}`);
}

function obj(file: string, v: unknown, field: string): Json {
  if (typeof v !== "object" || v === null || Array.isArray(v)) bad(file, `missing or invalid "${field}"`);
  return v as Json;
}
function num(file: string, v: unknown, field: string): number {
  if (typeof v !== "number" || !Number.isFinite(v)) bad(file, `missing or invalid "${field}"`);
  return v;
}
function str(file: string, v: unknown, field: string): string {
  if (typeof v !== "string" || v === "") bad(file, `missing or invalid "${field}"`);
  return v;
}
function bool(file: string, v: unknown, field: string): boolean {
  if (typeof v !== "boolean") bad(file, `missing or invalid "${field}"`);
  return v;
}

type Parsed = Pick<AdminRow, "date" | "verdict" | "numbers" | "rescoreOf">;

function parseSearch(file: string, j: Json): Parsed {
  const score = obj(file, j.score, "score");
  if (!Array.isArray(score.unrated)) bad(file, 'missing or invalid "score.unrated"');
  const threshold = obj(file, j.threshold, "threshold");
  const complete = bool(file, score.complete, "score.complete");
  const pass = bool(file, score.pass, "score.pass");
  const verdict: Verdict = !complete ? "incomplete" : pass ? "pass" : "fail";
  const parsed: Parsed = {
    date: str(file, j.date, "date"),
    verdict,
    numbers: {
      hitAt5: num(file, score.hitAt5, "score.hitAt5"),
      returned: num(file, score.returned, "score.returned"),
      failed: num(file, score.failed, "score.failed"),
      unratedCount: score.unrated.length,
      complete,
      hitsNeeded: num(file, threshold.hits, "threshold.hits"),
      questions: num(file, threshold.questions, "threshold.questions"),
    },
  };
  if (typeof j.source === "string" && j.source !== "") parsed.rescoreOf = path.basename(j.source);
  return parsed;
}

function parseRank(file: string, j: Json): Parsed {
  const v = j.verdict;
  if (v !== "PASS" && v !== "FAIL") bad(file, 'verdict is neither "PASS" nor "FAIL"');
  const thresholds = obj(file, j.thresholds, "thresholds");
  return {
    date: str(file, j.date, "date"),
    verdict: v === "PASS" ? "pass" : "fail",
    numbers: {
      meanMedcpt: num(file, j.meanMedcpt, "meanMedcpt"),
      meanPubmed: num(file, j.meanPubmed, "meanPubmed"),
      difference: num(file, j.difference, "difference"),
      medianMs50: num(file, j.medianMs50, "medianMs50"),
      ndcgMarginThreshold: num(file, thresholds.ndcgMargin, "thresholds.ndcgMargin"),
      speedThresholdMs: num(file, thresholds.speedMedianMs, "thresholds.speedMedianMs"),
    },
  };
}

function parseMetrics(file: string, j: Json): Parsed {
  const score = obj(file, j.score, "score");
  const threshold = obj(file, j.threshold, "threshold");
  return {
    date: str(file, j.date, "date"),
    verdict: bool(file, score.pass, "score.pass") ? "pass" : "fail",
    numbers: {
      precision: num(file, score.precision, "score.precision"),
      recall: num(file, score.recall, "score.recall"),
      precisionThreshold: num(file, threshold.precision, "threshold.precision"),
      recallThreshold: num(file, threshold.recall, "threshold.recall"),
    },
  };
}

function parseAnswers(file: string, j: Json): Parsed {
  const counts = obj(file, j.counts, "counts");
  return {
    date: str(file, j.startedAt, "startedAt"),
    verdict: "none",
    numbers: {
      modelId: str(file, j.modelId, "modelId"),
      total: num(file, counts.total, "counts.total"),
      answered: num(file, counts.answered, "counts.answered"),
    },
  };
}

const PARSERS: Record<Kind, (file: string, j: Json) => Parsed> = {
  search: parseSearch,
  rank: parseRank,
  metrics: parseMetrics,
  answers: parseAnswers,
};

function kindOf(name: string): Kind | null {
  if (!name.endsWith(".json")) return null;
  for (const kind of Object.keys(PREFIXES) as Kind[]) {
    if (name.startsWith(PREFIXES[kind])) return kind;
  }
  return null;
}

/**
 * Reads the committed result files and returns public rows per kind (SPEC-029 D9 to D13).
 * Throws, naming the file, when a file of a known kind can't be read, or in CI when it has no adding commit.
 */
export function loadResults(opts: { dir: string; exec: GitExec; ci: boolean }): Record<Kind, KindSection> {
  const rows: Record<Kind, AdminRow[]> = { search: [], rank: [], metrics: [], answers: [] };

  let names: string[];
  try {
    names = fs.readdirSync(opts.dir).sort();
  } catch {
    // Name the folder by its repository path only; the absolute path stays out of CI logs.
    throw new Error("Cannot read eval/results: folder not found");
  }

  // One git call for the whole folder (final review I1). A batch that names no file at all (git printed nothing, or
  // a stub that answers one hash per call) falls back to one lookup per file, as before.
  const added = names.some((n) => kindOf(n) !== null) ? findAddedCommits(opts.dir, opts.exec) : new Map<string, string>();
  const lookup = (abs: string): string | null =>
    added.size > 0 ? (added.get(repoPathOf(abs)) ?? null) : findAddedCommit(abs, opts.exec);

  for (const name of names) {
    const kind = kindOf(name);
    if (kind === null) continue;
    const abs = path.join(opts.dir, name);

    let raw: unknown;
    try {
      raw = JSON.parse(fs.readFileSync(abs, "utf8"));
    } catch {
      bad(name, "not valid JSON");
    }
    const parsed = PARSERS[kind](name, obj(name, raw, "(file)"));

    const commit = lookup(abs);
    if (commit === null && opts.ci) bad(name, "no adding commit found (is the checkout shallow?)");

    rows[kind].push({ kind, file: name, commit, ...parsed });
  }

  const section = (kind: Kind): KindSection => {
    // Newest first by date; the sort is stable and the input is already in file-name order.
    const sorted = [...rows[kind]].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
    return { kind, rows: sorted.slice(0, MAX_ROWS), earlier: Math.max(0, sorted.length - MAX_ROWS) };
  };
  return { search: section("search"), rank: section("rank"), metrics: section("metrics"), answers: section("answers") };
}
