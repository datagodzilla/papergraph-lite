import trial from "@/tests/fixtures/answer_trial.json";
import { createWebLlmModel } from "@/lib/answer/model";
import type { EvidenceSentence } from "@/lib/evidence/sentences";
import { runAnswer } from "@/lib/graph";
import { instrumentModel, scoreOutcome, toArticleViews, type ScoredOutcome } from "./answer-trial";
import { errorCode, type TrialFailure, type TrialOutcome } from "./record";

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
  const log = (line: string) => console.log(`[trial ${modelId}] ${line}`);
  let current = 0;
  const { model, stats } = instrumentModel(createWebLlmModel(modelId), debug ? (l) => log(`q${current + 1} ${l}`) : undefined);
  const t0 = performance.now();
  try {
    await model.load(() => {});
  } catch (err) {
    return { model_id: modelId, error: errorCode(err) }; // a fixed word, never the message
  }
  const loadSeconds = (performance.now() - t0) / 1000;

  const questions = trial.questions as TrialQuestion[];
  const scored: ScoredOutcome[] = [];
  for (const [i, q] of questions.entries()) {
    current = i;
    const draftsBefore = stats.drafts;
    let result: ScoredOutcome;
    try {
      // The model is already loaded, so runAnswer's own load returns at once.
      const outcome = await runAnswer({ question: q.question, articles: toArticleViews(q.sentences) }, { model });
      result = scoreOutcome(q.expect, outcome, stats.drafts > draftsBefore);
    } catch (err) {
      result = { readable: stats.drafts > draftsBefore, passed: false, failed: `run_error:${errorCode(err)}`, attempts: 0 };
    }
    if (debug) log(`q${i + 1} outcome=${result.failed ?? "passed"} attempts=${result.attempts}`);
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
  };
}

(window as unknown as { runModelTrial: typeof runModelTrial }).runModelTrial = runModelTrial;
