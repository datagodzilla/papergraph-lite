/** Shapes the admin page reads. Only the public fields of SPEC-029 D10 appear here. */

export type Kind = "search" | "rank" | "metrics" | "answers";

/** "none" is for answers: their pass or fail also needs a human review, which no file holds. */
export type Verdict = "pass" | "fail" | "incomplete" | "none";

export interface AdminRow {
  kind: Kind;
  /** The file's own `date` (or `startedAt` for answers), as an ISO string. */
  date: string;
  /** Short hash of the commit that added the file, or null when none is found (local builds only). */
  commit: string | null;
  /** Base name of the result file. */
  file: string;
  verdict: Verdict;
  numbers: Record<string, number | string | boolean>;
  /** Search re-scores only: the base name of the run that was re-scored. */
  rescoreOf?: string;
}

export interface KindSection {
  kind: Kind;
  /** Up to 10 rows, newest first. Empty means "Not run". */
  rows: AdminRow[];
  /** How many older rows were left out. */
  earlier: number;
}

/** Runs `git` with these arguments and returns its output. */
export type GitExec = (args: string[]) => string;
