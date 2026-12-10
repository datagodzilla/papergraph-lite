import type { CheckName } from "@/lib/answer/types";

// Pure helpers for e2e/answers-live.spec.ts and scripts/eval-answers.ts (T-023). Nothing here touches a browser or
// the network, and nothing keeps abstract or evidence-sentence text: only ids and the question. Since SPEC-023 a shown
// claim is a quoted abstract sentence, so a claim is kept as its sentence ids only (D10).

/** The fixed words for a question that never reached an outcome. */
export type FailureCode = "search_failed" | "timeout" | "page_lost" | "no_outcome";

export interface QuestionRecord {
  questionId: string;
  question: string;
  pmids: string[];
  status: "answered" | "not_enough_evidence" | "held_back" | "no_answer" | "failed";
  /** For `held_back`: which check. */
  check?: CheckName;
  /** For `failed`: why. */
  code?: FailureCode;
  /** For `answered`: each quote's sentence ids (SPEC-023 D10: never its text, which is abstract text). */
  claims?: { sentenceIds: string[] }[];
  /** The answer run's diagnostics steps (fixed code words and times, no text), when the page saved one (ISSUE-019). */
  steps?: StepCode[];
  /** For a grounding hold-back on the answer-eval build: the question words grounding named (SPEC-017 D3). For an
   * answer with dropped claims: the words those claims used without support (SPEC-021 D7). */
  missingWords?: string[];
  /** For `answered` on the answer-eval build: how many claims grounding dropped (SPEC-021 D7). */
  droppedClaims?: number;
  /** For a citation hold-back on the answer-eval build: the last attempt's problem lines (SPEC-022 D7). */
  citationProblems?: string[];
}

const WORD = /^[\p{L}\p{N}]{1,40}$/u;

/** SPEC-021 D7: the count in the eval build's `data-dropped-claims` attribute; anything but a whole number is dropped. */
export function droppedClaimsFrom(attr: string | null): number | undefined {
  return attr !== null && /^\d{1,3}$/.test(attr) ? Number(attr) : undefined;
}

/** A citation problem line: claim numbers, sentence IDs and fixed words only. */
const PROBLEM = /^[A-Za-z0-9 :,()'.-]{1,200}$/;

/** SPEC-022 D7: the lines in the eval build's `data-citation-problems` attribute (joined with " | "); others are dropped. */
export function citationProblemsFrom(attr: string | null): string[] | undefined {
  const lines = (attr ?? "")
    .split(" | ")
    .map((l) => l.trim())
    .map((l) => {
      if (PROBLEM.test(l)) return l;
      // Review of SPEC-022: keep which claim failed even when its line holds characters outside the plain set.
      const claim = /^(claim|pick) (\d{1,3}) /.exec(l);
      return claim ? `${claim[1]} ${claim[2]}: problem not recorded (unexpected characters)` : null;
    })
    .filter((l): l is string => l !== null);
  return lines.length > 0 ? lines : undefined;
}

/** The words in the eval build's `data-held-back-words` attribute; anything that is not a plain word is dropped. */
export function missingWordsFrom(attr: string | null): string[] | undefined {
  const words = (attr ?? "").split(" ").filter((w) => WORD.test(w));
  return words.length > 0 ? words : undefined;
}

export interface StepCode {
  name: string;
  ms: number;
  code: string;
}

export interface AnswersFile {
  startedAt: string;
  modelId: string;
  questions: QuestionRecord[];
}

/** The screen's fixed messages (SPEC-001 §5); the held-back text names the check as the screen words it. */
const HELD_BACK: Record<string, CheckName> = {
  "Answer held back: citation check": "citation",
  "Answer held back: relevance check": "relevance",
  "Answer held back: grounding check": "grounding",
  "Answer held back: number check": "number",
  "Answer held back: safety check": "output",
};
export const NOT_ENOUGH_TEXT = "Not enough evidence in these abstracts to answer.";
export const NO_ANSWER_TEXT = "No answer this time.";
export const HELD_BACK_PATTERN = /^Answer held back: (citation|relevance|grounding|number|safety) check$/;

/** What a status line on the answer panel says, or null for progress text and anything else. */
export function classifyText(text: string): { status: "held_back"; check: CheckName } | { status: "not_enough_evidence" } | { status: "no_answer" } | null {
  const t = text.trim();
  if (t in HELD_BACK) return { status: "held_back", check: HELD_BACK[t]! };
  if (t === NOT_ENOUGH_TEXT) return { status: "not_enough_evidence" };
  if (t === NO_ANSWER_TEXT) return { status: "no_answer" };
  return null;
}

/** One list item of a shown answer: only the sentence ids of its citation links are kept (SPEC-023 D10). */
export function claimsFromDom(items: { text: string; hrefs: string[] }[]): { sentenceIds: string[] }[] {
  return items.map((i) => ({ sentenceIds: i.hrefs.filter((h) => h.startsWith("#s-")).map((h) => h.slice(3)) }));
}

/** Same style as the other result files: ISO time with dashes, no milliseconds, then Z. */
export function answersFileName(startedAt: string): string {
  return `answers-${startedAt.replace(/\.\d+Z$/, "Z").replace(/:/g, "-")}.json`;
}

export function buildAnswersFile(startedAt: string, modelId: string, questions: QuestionRecord[]): AnswersFile {
  return { startedAt, modelId, questions };
}

/** The fixed word for an error caught while one question ran. Only the error's name and wording are read, never recorded. */
export function failureCodeOf(err: unknown): FailureCode {
  if (!(err instanceof Error)) return "no_outcome";
  if (err.name === "TimeoutError") return "timeout";
  if (/closed|crash/i.test(err.message)) return "page_lost";
  return "no_outcome";
}

/** The first question to reach the model may also download it (a cold download has taken over 20 minutes, ISSUE-017). */
export const FIRST_QUESTION_DEADLINE_MS = 35 * 60_000;
/** Each later question: search, load from cache, up to the app's own answer timeout. */
export const QUESTION_DEADLINE_MS = 6 * 60_000;

/** The long deadline applies until some question has finished the answer step, not just for question one. */
export function deadlineFor(modelLoadedOnce: boolean): number {
  return modelLoadedOnce ? QUESTION_DEADLINE_MS : FIRST_QUESTION_DEADLINE_MS;
}

/** Whether this outcome shows the model was loaded and used: an answer, or one held back after generating. */
export function modelLoadedBy(r: QuestionRecord): boolean {
  return r.status === "answered" || r.status === "held_back";
}

/** Consecutive failures to open Chrome after which the run stops instead of failing every question. */
export const LAUNCH_FAILURE_LIMIT = 2;
/** How long one Chrome launch may take. */
export const LAUNCH_DEADLINE_MS = 60_000;
export const LAUNCH_ABORT_MESSAGE = "Could not open Chrome with the trial profile. Close any Chrome using it and run again.";

export function shouldAbortLaunch(consecutiveFailures: number): boolean {
  return consecutiveFailures >= LAUNCH_FAILURE_LIMIT;
}

const CODE_WORD = /^[a-z0-9_]{1,40}$/;
/** A run is an answer run when it has the answer graph's first node. */
const ANSWER_FIRST_NODE = "select_evidence";

/**
 * The steps of the newest answer run in the diagnostics storage value that was saved at or after `sinceIso` (the
 * click), or undefined. Earlier runs belong to earlier questions, since every question shares the Chrome profile.
 * Every name and code is re-checked as a code word, so nothing free-form can reach the results file.
 */
export function answerStepsFrom(raw: string | null, sinceIso: string): StepCode[] | undefined {
  return newestRunSteps(raw, sinceIso, (steps) => steps.some((s) => s.name === ANSWER_FIRST_NODE));
}

/**
 * The step codes of the newest search run (no answer node) saved at or after `sinceIso`, or undefined when none was
 * saved, which means the search was still running (ISSUE-019 row 25: Q02's `search_failed` named no cause).
 */
export function searchStepsFrom(raw: string | null, sinceIso: string): StepCode[] | undefined {
  return newestRunSteps(raw, sinceIso, (steps) => !steps.some((s) => s.name === ANSWER_FIRST_NODE));
}

/** The newest saved run at or after `sinceIso` that `pick` accepts, as code words only. */
function newestRunSteps(raw: string | null, sinceIso: string, pick: (steps: StepCode[]) => boolean): StepCode[] | undefined {
  let runs: unknown;
  try {
    runs = JSON.parse(raw ?? "");
  } catch {
    return undefined;
  }
  if (!Array.isArray(runs)) return undefined;
  for (let i = runs.length - 1; i >= 0; i--) {
    const r = runs[i] as { at?: unknown; steps?: unknown };
    if (typeof r?.at !== "string" || r.at < sinceIso || !Array.isArray(r.steps)) continue;
    const steps = (r.steps as { name?: unknown; ms?: unknown; code?: unknown }[]).map((s) => ({
      name: typeof s?.name === "string" && CODE_WORD.test(s.name) ? s.name : "invalid",
      ms: typeof s?.ms === "number" && Number.isFinite(s.ms) ? Math.round(s.ms) : 0,
      code: typeof s?.code === "string" && CODE_WORD.test(s.code) ? s.code : "invalid",
    }));
    if (pick(steps)) return steps;
  }
  return undefined;
}

/** One line on why a run stopped: the last step and its code, and how many times the model was asked. */
export function stopReason(steps: StepCode[] | undefined): string {
  if (!steps || steps.length === 0) return "no steps saved";
  const last = steps[steps.length - 1]!;
  const attempts = steps.filter((s) => s.name === "generate").length;
  const why = steps.filter((s) => s.code.startsWith("retry_")).map((s) => s.code.slice("retry_".length));
  const retried = why.length > 0 ? ` (retried after ${why.join(", ")})` : "";
  return `${last.name}:${last.code}, ${attempts} attempt${attempts === 1 ? "" : "s"}${retried}`;
}
