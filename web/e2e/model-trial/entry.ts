import trial from "@/tests/fixtures/answer_trial.json";
import { hasModelInCache } from "@mlc-ai/web-llm";
import { createWebLlmModel } from "@/lib/answer/model";
import type { EvidenceSentence } from "@/lib/evidence/sentences";
import { runAnswer } from "@/lib/graph";
import { ANSWER_TIMEOUT_S } from "@/lib/config";
import { instrumentModel, scoreOutcome, makeProgressReporter, stageLine, toArticleViews, type ScoredOutcome } from "./answer-trial";
import { LOAD_DEADLINE_MS, cacheWord, errorCode, errorDetail, questionDeadlineMs, withDeadline, type TrialFailure, type TrialOutcome } from "./record";

interface TrialQuestion {
  question: string;
  expect: "answered" | "not_enough_evidence";
  sentences: EvidenceSentence[];
}

/**
 * Load one model once, then run every trial question through the app's runAnswer (evidence selection, prompt,
 * generate with retry, checks), the same path the site uses. With `debug`, each question's outcome code and each
 * raw reply go to the page console, which the spec forwards to the terminal; nothing is stored.
 */
async function runModelTrial(modelId: string, debug = false): Promise<TrialOutcome | TrialFailure> {
  const statusEl = document.getElementById("status");
  // The latest stage also shows on the page, so a slow download does not look like a frozen window (ISSUE-017).
  const log = (line: string) => {
    console.log(`[trial ${modelId}] ${line}`);
    if (statusEl) statusEl.textContent = `${modelId}: ${line}`;
  };
  // Debug only: real messages go to the terminal through the page console, never into the results.
  const detail = (where: string, err: unknown) => {
    if (debug) log(`${where} error: ${errorDetail(err)}`);
  };
  let current = 0;
  const { model, stats } = instrumentModel(createWebLlmModel(modelId), debug ? (l) => log(`q${current + 1} ${l}`) : undefined);
  // Warm or cold before the load, so load seconds can be read as "from the cache" or "with the download".
  let inCache: boolean | null = null;
  try {
    inCache = await hasModelInCache(modelId);
  } catch (err) {
    detail("cache check", err);
  }
  const cache = cacheWord(inCache);
  if (debug) log(`cache ${cache}`);
  const t0 = performance.now();
  if (debug) log(stageLine({ kind: "load_start" }));
  try {
    // A load that never settles is recorded as LoadTimeout after LOAD_DEADLINE_MS, not at the test timeout.
    await withDeadline(model.load(debug ? makeProgressReporter(log) : () => {}), LOAD_DEADLINE_MS, "LoadTimeout");
  } catch (err) {
    detail("load", err);
    return { model_id: modelId, error: errorCode(err), cache }; // a fixed word, never the message
  }
  const loadSeconds = (performance.now() - t0) / 1000;
  if (debug) log(stageLine({ kind: "load_done", seconds: loadSeconds }));

  const questions = trial.questions as TrialQuestion[];
  const scored: ScoredOutcome[] = [];
  for (const [i, q] of questions.entries()) {
    current = i;
    const draftsBefore = stats.drafts;
    const q0 = performance.now();
    if (debug) log(stageLine({ kind: "question_start", n: i + 1 }));
    let result: ScoredOutcome;
    // On a hang the run is aborted too, so the engine is told to stop generating.
    const abort = new AbortController();
    try {
      // The model is already loaded, so runAnswer's own load returns at once.
      const outcome = await withDeadline(
        runAnswer({ question: q.question, articles: toArticleViews(q.sentences) }, { model }, abort.signal),
        questionDeadlineMs(ANSWER_TIMEOUT_S),
        "QuestionHang",
      );
      result = scoreOutcome(q.expect, outcome, stats.drafts > draftsBefore);
    } catch (err) {
      abort.abort();
      detail(`q${i + 1}`, err);
      result = { readable: stats.drafts > draftsBefore, passed: false, failed: `run_error:${errorCode(err)}`, attempts: 0 };
    }
    if (debug) {
      log(stageLine({ kind: "question_done", n: i + 1, code: result.failed ?? "passed", attempts: result.attempts, seconds: (performance.now() - q0) / 1000 }));
    }
    scored.push(result);
  }
  return {
    model_id: modelId,
    load_seconds: Number(loadSeconds.toFixed(2)),
    questions: questions.length,
    readable: scored.filter((s) => s.readable).length,
    passed: scored.filter((s) => s.passed).length,
    chars_per_second: stats.genMs > 0 ? Number((stats.chars / (stats.genMs / 1000)).toFixed(1)) : 0,
    failed: scored.map((s) => s.failed),
    attempts: scored.map((s) => s.attempts),
    cache,
  };
}

(window as unknown as { runModelTrial: typeof runModelTrial }).runModelTrial = runModelTrial;
