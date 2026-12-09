// Helpers for the model trial that runs each question through the app's runAnswer (trial v2).
// Nothing here keeps reply text: only counts, fixed codes and timings. Replies are logged only through the
// optional `log` callback, which the harness turns on with MODEL_TRIAL_DEBUG=1 and which prints to the terminal.
import type { AnswerModel } from "@/lib/answer/model";
import { parseDraft } from "@/lib/answer/prompt";
import { SENTENCES_PER_PAPER } from "@/lib/config";
import type { EvidenceSentence } from "@/lib/evidence/sentences";
import { studyType } from "@/lib/evidence/study-type";
import type { AnswerOutcome, ArticleView } from "@/lib/graph";
import type { PubmedRecord } from "@/lib/types";

export interface ScoredOutcome {
  /** Some attempt of this question produced a draft that parsed (even if a later check or the timeout failed it). */
  readable: boolean;
  passed: boolean;
  /** A fixed code, or null when passed. */
  failed: string | null;
  /** Generate attempts the run used; 0 when the model was never called. */
  attempts: number;
}

/**
 * Minimal ArticleViews from a question's synthetic sentences, one per pmid in order of first appearance.
 * selectEvidence reads `rank`, `record.retracted` and `top`. The app builds `top` from the sentences that
 * match the search terms (which need PubMed's query translation, not available here), at most SENTENCES_PER_PAPER;
 * the trial takes the first SENTENCES_PER_PAPER of each paper in fixture order, so the cap is the app's and the
 * model is not starved by term matching. The rest are safe empty values.
 */
export function toArticleViews(sentences: EvidenceSentence[]): ArticleView[] {
  const byPmid = new Map<string, EvidenceSentence[]>();
  for (const s of sentences) byPmid.set(s.pmid, [...(byPmid.get(s.pmid) ?? []), s]);
  return [...byPmid.entries()].map(([pmid, own], i): ArticleView => {
    const record: PubmedRecord = {
      pmid,
      title: "",
      titleSource: "missing",
      abstract: [],
      mesh: [],
      keywords: [],
      articleTypes: [],
      journal: "",
      year: null,
      retracted: false,
    };
    return {
      record,
      rank: i + 1,
      sentences: own,
      top: own.slice(0, SENTENCES_PER_PAPER),
      criteria: [],
      metrics: [],
      studyType: studyType(record),
      citations: null,
    };
  });
}

/** Score one runAnswer outcome. `anyDraft` is whether any reply during the run parsed (see instrumentModel). An answerable question passes on `answered`; the unanswerable one on a decline. */
export function scoreOutcome(
  expect: "answered" | "not_enough_evidence",
  outcome: AnswerOutcome,
  anyDraft: boolean,
): ScoredOutcome {
  const attempts = outcome.timings.filter((t) => t.name === "generate").length;
  const done = (passed: boolean, failed: string | null): ScoredOutcome => ({ readable: anyDraft, passed, failed, attempts });
  if (expect === "not_enough_evidence") {
    if (outcome.status === "not_enough_evidence") return done(true, null);
    if (outcome.status === "answered") return done(false, "answered_anyway");
  } else {
    if (outcome.status === "answered") return done(true, null);
    if (outcome.status === "not_enough_evidence") return done(false, "declined");
  }
  if (outcome.status === "held_back") return done(false, `held_back:${outcome.check}`);
  if (outcome.status === "model_error") return done(false, `model_error:${outcome.code}`);
  return done(false, "unexpected");
}

/**
 * Wrap a model to total the characters it generates, the time spent generating and the replies that parse as a draft, and to hand each raw reply
 * to `log` when one is given. Load and the replies themselves pass through unchanged.
 */
export function instrumentModel(
  inner: AnswerModel,
  log?: (line: string) => void,
): { model: AnswerModel; stats: { chars: number; genMs: number; drafts: number } } {
  const stats = { chars: 0, genMs: 0, drafts: 0 };
  const model: AnswerModel = {
    load: (onProgress, signal) => inner.load(onProgress, signal),
    async generate(messages, opts) {
      const t0 = performance.now();
      const reply = await inner.generate(messages, opts);
      stats.genMs += performance.now() - t0;
      stats.chars += reply.length;
      if (parseDraft(reply)) stats.drafts += 1;
      log?.(`reply: ${reply}`);
      return reply;
    },
  };
  return { model, stats };
}
