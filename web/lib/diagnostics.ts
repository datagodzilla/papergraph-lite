/**
 * Local diagnostics (SPEC-001 R22): step times and codes for the last 50 runs, kept in this browser only.
 * Question text, queries and article text are never saved. Each run is rebuilt from a fixed list of fields,
 * so nothing extra can ride along. Every storage call is guarded: if storage is blocked, nothing is kept
 * and nothing throws.
 */

export interface RunLog {
  at: string;
  steps: { name: string; ms: number; code: string }[];
  resultCount: number;
}

export const MAX_RUNS = 50;
export const STORAGE_KEY = "papergraph-lite:diagnostics:v1";

const CODE_WORD = /^[a-z0-9_]{1,40}$/;

function clean(run: unknown): RunLog | null {
  if (typeof run !== "object" || run === null) return null;
  const r = run as Record<string, unknown>;
  if (typeof r.at !== "string" || r.at.length > 40) return null;
  if (!Array.isArray(r.steps)) return null;
  if (typeof r.resultCount !== "number" || !Number.isFinite(r.resultCount)) return null;
  const steps: RunLog["steps"] = [];
  for (const s of r.steps.slice(0, 20)) {
    if (typeof s !== "object" || s === null) return null;
    const { name, ms, code } = s as Record<string, unknown>;
    if (typeof name !== "string" || typeof ms !== "number" || typeof code !== "string") return null;
    steps.push({
      name: CODE_WORD.test(name) ? name : "invalid",
      ms: Number.isFinite(ms) && ms >= 0 ? Math.round(ms) : 0,
      code: CODE_WORD.test(code) ? code : "invalid",
    });
  }
  return { at: r.at, steps, resultCount: Math.max(0, Math.trunc(r.resultCount)) };
}

function store(): Storage | null {
  try {
    return typeof localStorage === "undefined" || localStorage === null ? null : localStorage;
  } catch {
    return null;
  }
}

/** Saved runs, oldest first. Anything unreadable gives `[]`. */
export function list(): RunLog[] {
  try {
    const raw = store()?.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const runs: RunLog[] = [];
    for (const item of parsed) {
      const c = clean(item);
      if (!c) return [];
      runs.push(c);
    }
    return runs.slice(-MAX_RUNS);
  } catch {
    return [];
  }
}

/** Save one finished run. The 51st removes the oldest. */
export function record(run: RunLog): void {
  try {
    const c = clean(run);
    if (!c) return;
    const next = [...list(), c].slice(-MAX_RUNS);
    store()?.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    /* storage blocked or full: keep nothing */
  }
}

/** The saved runs as JSON text. It holds only the fixed fields. */
export function exportJson(): string {
  return JSON.stringify(list(), null, 2);
}

export function clear(): void {
  try {
    store()?.removeItem(STORAGE_KEY);
  } catch {
    /* storage blocked */
  }
}
