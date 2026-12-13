/**
 * rank:sheet - the MedCPT blind rating sheet (SPEC-025 D8, M3 Task 5).
 *
 *   npm run rank:sheet -- --from ../eval/results/rank-run-<time>.json --out-dir <session scratchpad>
 *
 * Lists each question's papers (the union of PubMed's and MedCPT's top 10) in a fixed shuffled order, with no rank or
 * order, fetches their titles and abstracts from PubMed, and writes rank-sheet.md and rank_ratings_template.json to
 * --out-dir. The sheet shows abstract text, so --out-dir must be outside the repository (exit 3 otherwise).
 *
 * Pairs already rated in --rated (default ../eval/rank_relevance.json) are left off, so only new pairs need rating
 * (SPEC-027 D5). A missing or invalid --rated file is exit 3; for a sheet of every pair, pass a file holding []. Merge the filled-in template with rank:merge.
 *
 * Options: --from <rank-run file> --out-dir <folder> --questions <file> --rated <file>
 * Exit codes: 0 written, 3 invalid input or PubMed unreachable.
 */
import path from "node:path";
import { parseArgs } from "node:util";

import { runRankSheet } from "@/lib/rank/rank-eval-run";
import { finish, nodeDeps } from "@/lib/scoring-node";

async function main(): Promise<void> {
  const { values } = parseArgs({
    options: {
      from: { type: "string" },
      "out-dir": { type: "string" },
      questions: { type: "string", default: "../eval/questions.json" },
      rated: { type: "string", default: "../eval/rank_relevance.json" },
    },
    strict: true,
  });
  if (!values.from || !values["out-dir"]) {
    console.error("Cannot continue: --from <rank-run file> and --out-dir <session scratchpad> are required.");
    process.exitCode = 3;
    return;
  }
  const repoRoot = path.resolve(process.cwd(), "..");
  finish(await runRankSheet({ from: values.from, questionsPath: values.questions, outDir: values["out-dir"], repoRoot, ratedPath: values.rated }, nodeDeps()));
}

main().catch((e: unknown) => {
  // The name only: a message could carry text from a paper.
  console.error(`Cannot continue: internal error (${e instanceof Error ? e.name : "unknown"}); the sheet may be incomplete.`);
  process.exitCode = 3;
});
