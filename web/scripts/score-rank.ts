/**
 * score:rank - the MedCPT experiment score (SPEC-001 §6 MedCPT row, SPEC-025 D8, M3 Task 5).
 *
 *   npm run score:rank -- --from ../eval/results/rank-run-<time>.json
 *
 * Scores MedCPT's top 10 against PubMed's with nDCG@10 on Max's blind ratings (eval/rank_relevance.json), checks the
 * 50-paper median ranking time and the copy check, and writes eval/results/score-rank-<time>.json. Before any rating,
 * it lists every unrated pair (INCOMPLETE).
 *
 * Options: --from <rank-run file> --ratings <file> --out-dir <folder>
 * Exit codes: 0 PASS, 1 FAIL, 2 INCOMPLETE, 3 invalid input (nothing written).
 */
import { parseArgs } from "node:util";

import { runScoreRank } from "@/lib/rank/rank-eval-run";
import { finish, nodeDeps } from "@/lib/scoring-node";

async function main(): Promise<void> {
  const { values } = parseArgs({
    options: {
      from: { type: "string" },
      ratings: { type: "string", default: "../eval/rank_relevance.json" },
      "out-dir": { type: "string", default: "../eval/results" },
    },
    strict: true,
  });
  if (!values.from) {
    console.error("Cannot score: --from <rank-run file> is required.");
    process.exitCode = 3;
    return;
  }
  finish(await runScoreRank({ from: values.from, ratingsPath: values.ratings, outDir: values["out-dir"] }, nodeDeps()));
}

main().catch((e: unknown) => {
  console.error(`Cannot score: internal error (${e instanceof Error ? e.name : "unknown"}); nothing was scored and no file was written.`);
  process.exitCode = 3;
});
