// Pure helpers for the model trial: fixed-word error codes, byte sums, id checks and result records.
// Nothing here keeps error messages, reply text or sentence text.

const MODEL_ERROR_CODES = new Set(["no_webgpu", "out_of_memory", "load_failed"]);
const SAFE_NAME = /^[A-Za-z][A-Za-z0-9_]{0,60}$/;

/** A fixed word for a thrown value: the ModelError code, else the error's name; never the message. */
export function errorCode(err: unknown): string {
  if (err instanceof Error) {
    const code = (err as { code?: unknown }).code;
    if (err.name === "ModelError" && typeof code === "string" && MODEL_ERROR_CODES.has(code)) return code;
    return SAFE_NAME.test(err.name) ? err.name : "Error";
  }
  return "unknown";
}

/** What the spec saw happen to the page while it waited on page.evaluate. */
export interface PageEvents {
  crashed: boolean;
  closed: boolean;
  /** The main frame navigated (or reloaded) after the trial started, which destroys page.evaluate's context. */
  navigated: boolean;
}

/**
 * The code for an error caught around page.evaluate. A crashed or closed page rejects with a plain Error, which
 * errorCode can only call "Error" (ISSUE-017), so the page's own events name it instead.
 */
export function outerErrorCode(err: unknown, events: PageEvents): string {
  if (events.crashed) return "PageCrash";
  if (events.closed) return "PageClosed";
  if (events.navigated) return "PageNavigated";
  return errorCode(err);
}

/** How many times one model's trial may reopen a lost page. Weights already fetched stay cached across resumes. */
export const RESUME_LIMIT = 3;
const RESUMABLE = new Set(["PageNavigated", "PageClosed", "PageCrash"]);

/** Whether to reopen the harness and load again: the page was lost (not a model failure) and resumes remain. */
export function shouldResume(code: string, resumesSoFar: number): boolean {
  return RESUMABLE.has(code) && resumesSoFar < RESUME_LIMIT;
}

/** Total of the sizes that are real, non-negative numbers (Playwright reports -1 when a size is unknown). */
export function sumBytes(sizes: Array<number | null | undefined>): number {
  let total = 0;
  for (const n of sizes) if (typeof n === "number" && Number.isFinite(n) && n > 0) total += n;
  return total;
}

/** Requested ids that the package does not list. */
export function unknownIds(ids: string[], known: string[]): string[] {
  const set = new Set(known);
  return ids.filter((id) => !set.has(id));
}

export interface TrialOutcome {
  model_id: string;
  load_seconds: number;
  questions: number;
  readable: number;
  passed: number;
  /** Reply length over generation time. WebLLM usage is not exposed by AnswerModel. */
  chars_per_second: number;
  /** First failed check per question, in fixture order; no reply text. */
  failed: Array<string | null>;
  /** Generate attempts per question (runAnswer pipeline); absent in single-shot results. */
  attempts?: number[];
  /** Whether the weights were already cached before load (hasModelInCache). */
  cache?: CacheState;
  /** Times the trial page was reopened after it was lost mid-run (ISSUE-017); absent when it never was. */
  resumes?: number;
}
export interface TrialFailure {
  model_id: string;
  error: string;
  cache?: CacheState;
  resumes?: number;
}

function origins(seen: string[], local: string): string[] {
  return [...new Set(seen.map((o) => (o === local ? "local harness server" : o)))].sort();
}

/** The results-file record for one model: its scores, or a fixed-word error, plus bytes and origins seen. */
export function buildModelRecord(
  outcome: TrialOutcome | TrialFailure,
  seenOrigins: string[],
  bytes: number,
  localOrigin: string,
): Record<string, unknown> {
  const common = {
    transferred_bytes: bytes,
    request_origins: origins(seenOrigins, localOrigin),
    ...(outcome.cache ? { cache: outcome.cache } : {}),
    ...(outcome.resumes ? { resumes: outcome.resumes } : {}),
  };
  const transferred_mb = Number((bytes / 1_000_000).toFixed(1));
  if ("error" in outcome) return { model_id: outcome.model_id, error: outcome.error, transferred_mb, ...common };
  return {
    model_id: outcome.model_id,
    load_seconds: outcome.load_seconds,
    speed: {
      chars_per_second: outcome.chars_per_second,
      unit: "characters per second (the model interface does not report token usage)",
    },
    readable_share: outcome.readable / outcome.questions,
    pass_all_checks_share: outcome.passed / outcome.questions,
    failed_checks: outcome.failed,
    ...(outcome.attempts
      ? {
          attempts: outcome.attempts,
          first_try_pass_share:
            outcome.failed.filter((f, i) => f === null && outcome.attempts?.[i] === 1).length / outcome.questions,
        }
      : {}),
    transferred_bytes: bytes,
    transferred_mb,
    request_origins: common.request_origins,
    ...(outcome.cache ? { cache: outcome.cache } : {}),
    ...(outcome.resumes ? { resumes: outcome.resumes } : {}),
  };
}

/** The records with `incoming` added, or replacing the record of the same model_id in place. Input is not changed. */
export function mergeRecords(existing: Record<string, unknown>[], incoming: Record<string, unknown>): Record<string, unknown>[] {
  const at = existing.findIndex((r) => r.model_id === incoming.model_id);
  if (at === -1) return [...existing, incoming];
  return existing.map((r, i) => (i === at ? incoming : r));
}

/** Race a promise against a deadline. At the deadline it rejects with an Error whose name is `name`. The timer is always cleared. */
export function withDeadline<T>(promise: Promise<T>, ms: number, name: string): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const deadline = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      const err = new Error(name);
      err.name = name;
      reject(err);
    }, ms);
  });
  return Promise.race([promise, deadline]).finally(() => clearTimeout(timer));
}

/** Origin only, never the path or query. Schemes with no origin (data:) keep just the scheme. */
export function originOf(url: string): string {
  const u = new URL(url);
  return u.origin === "null" ? u.protocol : u.origin;
}

/** The model records of a parsed results file; anything unexpected counts as empty, entries that are not objects are dropped. */
export function modelsFrom(parsed: unknown): Record<string, unknown>[] {
  if (typeof parsed !== "object" || parsed === null) return [];
  const models = (parsed as { models?: unknown }).models;
  if (!Array.isArray(models)) return [];
  return models.filter((m): m is Record<string, unknown> => typeof m === "object" && m !== null && !Array.isArray(m));
}

/**
 * The results file body. `pipeline` and `evidence` are fixed words: v2 changed the retries and also the
 * evidence the model sees (v1 sent every fixture sentence; v2 goes through selectEvidence, at most 3 per paper,
 * round-robin), so a pass-rate change cannot be put down to retries alone.
 */
export function buildResults(
  date: string,
  webLlmVersion: string,
  questions: number,
  models: Record<string, unknown>[],
): Record<string, unknown> {
  return {
    script: "model-trial",
    pipeline: "runAnswer",
    evidence: "first_3_per_paper_fixture_order",
    date,
    web_llm_version: webLlmVersion,
    questions,
    models,
  };
}

/** Most time one model's load may take. A cold 886 MB download at 0.66 MB/s is about 22 minutes. On expiry: `LoadTimeout`. */
export const LOAD_DEADLINE_MS = 30 * 60_000;

/** A question's own deadline: runAnswer's timeout (ANSWER_TIMEOUT_S) plus a minute. On expiry: `run_error:QuestionHang`. */
export function questionDeadlineMs(answerTimeoutS: number): number {
  return answerTimeoutS * 1000 + 60_000;
}

// Worst case for one model is LOAD_DEADLINE_MS + 6 * questionDeadlineMs(90) = 30 + 15 = 45 minutes. The model deadline and the
// Playwright test timeout stay above it, so a stage hang is recorded by its own deadline first.
/** Playwright's timeout for one model's test. */
export const PER_MODEL_TIMEOUT_MS = 55 * 60_000;
/** The whole-model deadline, five minutes under the test timeout. */
export const PER_MODEL_DEADLINE_MS = PER_MODEL_TIMEOUT_MS - 5 * 60_000;

/** `name: message` plus the first stack lines. For the terminal under MODEL_TRIAL_DEBUG=1 only; never stored. */
export function errorDetail(err: unknown, stackLines = 3): string {
  if (!(err instanceof Error)) return `non-error: ${String(err)}`;
  const head = `${err.name}: ${err.message}`;
  const frames = (err.stack ?? "")
    .split("\n")
    .filter((l) => /^\s+at /.test(l))
    .slice(0, stackLines);
  return [head, ...frames].join("\n");
}

export type CacheState = "warm" | "cold" | "unknown";

/** hasModelInCache's answer as a fixed word; null when it could not be asked. */
export function cacheWord(inCache: boolean | null): CacheState {
  return inCache === null ? "unknown" : inCache ? "warm" : "cold";
}
