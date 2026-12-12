// M3 Task 5 (T-030): the rank:sheet and score:rank command runs, with injected files, PubMed client and clock (the
// pattern of lib/scoring-run.ts). The sheet shows abstract text and goes only to the session scratchpad; everything
// written into the repository holds ids, numbers and hashes only.
import { createHash } from "node:crypto";
import path from "node:path";

import type { PubmedClient } from "@/lib/pubmed/client";
import {
  NDCG_MARGIN,
  RATED_TOP,
  SPEED_MEDIAN_MS,
  buildSheet,
  parseRankRatings,
  parseRankRun,
  scoreRank,
  sheetOutDirProblem,
} from "@/lib/rank/rank-eval";
import { ScoreInputError, parseQuestions } from "@/lib/scoring";
import type { CliOutcome, FsLike } from "@/lib/scoring-run";
import type { PubmedRecord } from "@/lib/types";

export interface RankEvalDeps {
  fs: FsLike;
  client: Pick<PubmedClient, "fetchRecords">;
  now: () => Date;
}

export const SHEET_FILE = "rank-sheet.md";
export const TEMPLATE_FILE = "rank_ratings_template.json";

const invalid = (message: string): CliOutcome => ({ exitCode: 3, lines: [`Cannot continue: ${message}`], outPath: null });
const sha256 = (text: string) => createHash("sha256").update(text, "utf8").digest("hex");
const stamp = (d: Date) => d.toISOString().replace(/\.\d+Z$/, "Z").replace(/:/g, "-");

async function readJson(fs: FsLike, p: string, what: string, optional = false): Promise<{ value: unknown; text: string | null }> {
  const text = await fs.readTextIfExists(p);
  if (text === null) {
    if (optional) return { value: [], text: null };
    throw new ScoreInputError(`${what} not found at ${p}`);
  }
  try {
    return { value: JSON.parse(text), text };
  } catch {
    throw new ScoreInputError(`${what} at ${p} is not valid JSON`);
  }
}

function recordText(r: PubmedRecord | undefined, pmid: string): string[] {
  if (!r) return [`*PubMed returned no record for PMID ${pmid}; look it up on PubMed to rate it.*`];
  const head = `**${r.title}** (${r.journal || "journal not given"}${r.year ? `, ${r.year}` : ""})`;
  const body = r.abstract.length ? r.abstract.map((p) => (p.label ? `**${p.label}:** ${p.text}` : p.text)) : ["*No abstract.*"];
  return [head, "", ...body];
}

/**
 * rank:sheet. Reads a rank-run file, lists each question's papers in the D8 blind order, fetches their titles and
 * abstracts, and writes the sheet (Markdown) and a ratings template (ids, rating null) to `outDir`, which must be
 * outside the repository.
 */
export async function runRankSheet(
  opts: { from: string; questionsPath: string; outDir: string; repoRoot: string },
  deps: RankEvalDeps,
): Promise<CliOutcome> {
  const problem = sheetOutDirProblem(opts.outDir, opts.repoRoot);
  if (problem) return invalid(problem);
  try {
    const run = parseRankRun((await readJson(deps.fs, opts.from, "rank-run file")).value);
    const questions = parseQuestions((await readJson(deps.fs, opts.questionsPath, "questions file")).value);
    const text = new Map(questions.map((q) => [q.id, q.question]));
    const rows = buildSheet(run);
    const lines = [
      "# Blind rating sheet (SPEC-025 D8)",
      "",
      `Rate each paper for its question: 0 = not relevant, 1 = partly relevant, 2 = relevant. Put each rating in ${TEMPLATE_FILE} (replace null), then save that file as eval/rank_relevance.json. Papers are in a fixed shuffled order.`,
      "",
    ];
    for (const qid of [...new Set(rows.map((r) => r.questionId))]) {
      const pmids = rows.filter((r) => r.questionId === qid).map((r) => r.pmid);
      const records = new Map((await deps.client.fetchRecords(pmids)).map((r) => [r.pmid, r]));
      lines.push(`## ${qid}: ${text.get(qid) ?? "(question not in the questions file)"}`, "");
      pmids.forEach((pmid, i) => {
        lines.push(`### ${qid} · ${i + 1} of ${pmids.length} · PMID ${pmid}`, "", ...recordText(records.get(pmid), pmid), "");
      });
    }
    const sheetPath = path.join(opts.outDir, SHEET_FILE);
    const templatePath = path.join(opts.outDir, TEMPLATE_FILE);
    await deps.fs.writeText(sheetPath, lines.join("\n"));
    await deps.fs.writeText(templatePath, JSON.stringify(rows.map((r) => ({ ...r, rating: null })), null, 2) + "\n");
    return {
      exitCode: 0,
      lines: [`Sheet: ${rows.length} papers across ${new Set(rows.map((r) => r.questionId)).size} questions.`, `Wrote ${sheetPath}`, `Wrote ${templatePath}`],
      outPath: sheetPath,
    };
  } catch (e) {
    if (e instanceof ScoreInputError) return invalid(e.message);
    if (e instanceof Error && e.name === "PubmedUnavailableError") return invalid("PubMed is unreachable; nothing was written");
    throw e;
  }
}

/**
 * score:rank. Scores MedCPT's order against PubMed's from a rank-run file and the blind ratings, and writes
 * eval/results/score-rank-<time>.json. Exit codes: 0 PASS, 1 FAIL, 2 INCOMPLETE, 3 invalid input (nothing written).
 */
export async function runScoreRank(opts: { from: string; ratingsPath: string; outDir: string }, deps: RankEvalDeps): Promise<CliOutcome> {
  try {
    const runIn = await readJson(deps.fs, opts.from, "rank-run file");
    const ratingsIn = await readJson(deps.fs, opts.ratingsPath, "ratings file", true);
    const run = parseRankRun(runIn.value);
    const score = scoreRank(run, parseRankRatings(ratingsIn.value));
    const now = deps.now();
    const { copyPass, ...rest } = score;
    const result = {
      spec: "SPEC-025",
      script: "score-rank",
      date: now.toISOString(),
      from: path.basename(opts.from),
      runDate: run.date,
      rankTimeoutS: run.rankTimeoutS,
      inputs: { runSha256: sha256(runIn.text as string), ratingsSha256: ratingsIn.text === null ? null : sha256(ratingsIn.text) },
      thresholds: { ndcgMargin: NDCG_MARGIN, speedMedianMs: SPEED_MEDIAN_MS, ratedTop: RATED_TOP },
      copyCheck: copyPass,
      ...rest,
    };
    const outPath = path.join(opts.outDir, `score-rank-${stamp(now)}.json`);
    await deps.fs.writeText(outPath, JSON.stringify(result, null, 2) + "\n");
    const n = (x: number | null) => (x === null ? "n/a" : String(x));
    return {
      exitCode: score.verdict === "PASS" ? 0 : score.verdict === "FAIL" ? 1 : 2,
      lines: [
        `Verdict: ${score.verdict}${score.reasons.length ? ` (${score.reasons.join(", ")})` : ""}`,
        `nDCG@${RATED_TOP}: MedCPT ${score.meanMedcpt.toFixed(3)}, PubMed ${score.meanPubmed.toFixed(3)}, difference ${score.difference.toFixed(3)} (needs >= ${NDCG_MARGIN}; ${score.questionsScored} questions scored)`,
        `Median ranking time: ${n(score.medianMs50)} ms for 50 papers (needs <= ${SPEED_MEDIAN_MS}); ${n(score.medianMsAll)} ms over all ranked questions`,
        `Copy check: ${copyPass ? "same order" : "FAILED"}. Unrated pairs: ${score.unrated.length}.`,
        `Wrote ${outPath}`,
      ],
      outPath,
    };
  } catch (e) {
    if (e instanceof ScoreInputError) return invalid(e.message);
    throw e;
  }
}
