/**
 * eval:answers - the M2 answer numbers (SPEC-001 AC14, T-023).
 *
 *   npm run eval:answers                        # reads the newest eval/results/answers-*.json
 *   npm run eval:answers -- <file>              # or the file you name
 *
 * Prints how many questions got an answer, whether every answer shown cites sentences from its own results (the in-browser checks are not re-run), and the count per status.
 * Then uploads to the LangSmith dataset papergraph-lite-questions, but only when LANGSMITH_API_KEY is set; with no
 * key it says so and makes no network call. Run on Max's Mac after `ANSWER_EVAL=1 ... answers-live.spec.ts`.
 */
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

import { buildEvalPayload, citesOwnResults, type EvalPayload } from "@/lib/evals/payload";
import type { AnswerOutcome } from "@/lib/graph";
import { stopReason, type AnswersFile, type QuestionRecord } from "../e2e/answers-live/record";
import { uploadEvals } from "./eval-upload";

/** The newest `answers-*.json` in a folder (the stamp sorts as text), or null. */
export function newestAnswersFile(dir: string): string | null {
  const names = readdirSync(dir).filter((n) => /^answers-.*\.json$/.test(n) && !n.startsWith("answers-summary-")).sort();
  const last = names[names.length - 1];
  return last ? path.join(dir, last) : null;
}

/** `answers-<stamp>.json` to `answers-summary-<stamp>.json`. */
export function summaryFileName(answersFile: string): string {
  return answersFile.replace(/^answers-/, "answers-summary-");
}

/** What is committed: ids, statuses and counts. No question text, no claim text, nothing free-form. */
export function buildSummary(data: AnswersFile) {
  return {
    modelId: data.modelId,
    startedAt: data.startedAt,
    counts: summarize(data.questions),
    questions: data.questions.map((r) => ({
      questionId: r.questionId,
      status: statusOf(r),
      pmids: r.pmids,
      citedSentenceIds: (r.claims ?? []).map((c) => c.sentenceIds),
      ...(r.steps ? { steps: r.steps } : {}),
      ...(r.droppedClaims !== undefined ? { droppedClaims: r.droppedClaims } : {}),
    })),
  };
}

function statusOf(r: QuestionRecord): string {
  if (r.status === "held_back") return `held_back:${r.check}`;
  if (r.status === "failed") return `failed:${r.code}`;
  return r.status;
}

/** Whether a shown answer cites sentences of its own results (see `citesOwnResults`). The in-browser checks are not re-run. */
function answerCitesOwnResults(r: QuestionRecord): boolean {
  return citesOwnResults(r.claims ?? [], r.pmids);
}

export function summarize(records: QuestionRecord[]): {
  total: number;
  answered: number;
  /** SPEC-021 D7: answers shown with at least one claim dropped (since SPEC-023: a pick dropped by a check). */
  answeredWithDrops: number;
  everyAnswerCitesOwnResults: boolean;
  byStatus: Record<string, number>;
} {
  const byStatus: Record<string, number> = {};
  for (const r of records) byStatus[statusOf(r)] = (byStatus[statusOf(r)] ?? 0) + 1;
  const answers = records.filter((r) => r.status === "answered");
  const answeredWithDrops = answers.filter((r) => (r.droppedClaims ?? 0) > 0).length;
  return { total: records.length, answered: answers.length, answeredWithDrops, everyAnswerCitesOwnResults: answers.every(answerCitesOwnResults), byStatus };
}

/** Records to upload payloads. Sentence ids are all the file holds, so the citations are rebuilt with empty text. */
export function toPayloads(records: QuestionRecord[]): EvalPayload[] {
  return records.map((r) => {
    let outcome: AnswerOutcome;
    if (r.status === "answered") {
      outcome = {
        status: "answered",
        findings: { quotes: [], groups: [] },
        timings: [],
        droppedClaims: r.droppedClaims ?? 0,
        claims: (r.claims ?? []).map((c) => ({
          text: "",
          citations: c.sentenceIds.map((id) => ({ id, pmid: id.split(":")[0] ?? "", section: null, text: "" })),
        })),
      };
    } else if (r.status === "not_enough_evidence") {
      outcome = { status: "not_enough_evidence", timings: [] };
    } else if (r.status === "held_back") {
      // The status is taken from the record below, so a file from before SPEC-023 keeps its own check name.
      outcome = { status: "held_back", check: "citation", timings: [] };
    } else {
      outcome = { status: "model_error", code: "unreadable", timings: [] };
    }
    const payload = buildEvalPayload({ questionId: r.questionId, question: r.question, pmids: r.pmids, outcome });
    // The screen shows "No answer this time." for a model problem; the run's own words keep the cause.
    return r.status === "no_answer" || r.status === "failed" || r.status === "held_back" ? { ...payload, status: statusOf(r) } : payload;
  });
}

export interface RunOptions {
  resultsDir: string;
  /** A file to use instead of the newest. */
  file?: string;
  env: Record<string, string | undefined>;
  print?: (line: string) => void;
  upload?: typeof uploadEvals;
}

export async function runEvalAnswers(opts: RunOptions): Promise<"uploaded" | "skipped_no_key"> {
  const print = opts.print ?? ((l: string) => console.log(l));
  const file = opts.file ?? newestAnswersFile(opts.resultsDir);
  if (!file) throw new Error(`No answers file in ${opts.resultsDir}. Run the live eval first (e2e/answers-live.spec.ts).`);
  const data = JSON.parse(readFileSync(file, "utf8")) as AnswersFile;
  const s = summarize(data.questions);
  const summaryPath = path.join(path.dirname(file), summaryFileName(path.basename(file)));
  writeFileSync(summaryPath, JSON.stringify(buildSummary(data), null, 2) + "\n");
  print(`File: ${path.basename(file)}; summary for git: ${path.basename(summaryPath)}`);
  print(`${s.answered} of ${s.total} questions got an answer`);
  print(`Every answer shown cites sentences from its own results: ${s.everyAnswerCitesOwnResults ? "yes" : "NO"} (citation, relevance and safety checks ran in the browser and are not re-run here)`);
  print("Per status:");
  for (const [status, n] of Object.entries(s.byStatus).sort()) print(`  ${status}: ${n}`);
  const withDrops = data.questions.filter((r) => r.status === "answered" && (r.droppedClaims ?? 0) > 0);
  if (withDrops.length > 0) {
    print(`${s.answeredWithDrops} of ${s.answered} answers dropped claims`);
    for (const r of withDrops) {
      const words = r.missingWords?.length ? `; missing words: ${r.missingWords.join(", ")}` : "";
      print(`  ${r.questionId} answered: dropped ${r.droppedClaims}${words}`);
    }
  }
  const unanswered = data.questions.filter((r) => r.status !== "answered");
  if (unanswered.length > 0) {
    print("Where each unanswered question stopped (diagnostics step codes):");
    for (const r of unanswered) {
      const words = r.missingWords?.length ? `; missing words: ${r.missingWords.join(", ")}` : "";
      const cites = r.citationProblems?.length ? `; citation problems: ${r.citationProblems.join(" | ")}` : "";
      print(`  ${r.questionId} ${statusOf(r)}: ${stopReason(r.steps)}${words}${cites}`);
    }
  }
  const result = await (opts.upload ?? uploadEvals)(toPayloads(data.questions), opts.env);
  print(result === "uploaded" ? "Uploaded to LangSmith dataset papergraph-lite-questions." : "LangSmith upload skipped: LANGSMITH_API_KEY is not set.");
  return result;
}

if (/eval-answers\.[cm]?[jt]s$/.test(process.argv[1] ?? "")) {
  runEvalAnswers({ resultsDir: "../eval/results", file: process.argv[2], env: process.env }).catch((e: unknown) => {
    // The message names a file or a folder only; it never carries answer text.
    console.error(e instanceof Error ? e.message : "eval:answers failed");
    process.exitCode = 1;
  });
}
