/**
 * rank:merge - add new blind ratings to the committed ratings file (SPEC-027 D5).
 *
 *   npm run rank:merge -- --from <scratchpad>/rank_ratings_template.json --into ../eval/rank_relevance.json
 *
 * Reads the filled-in template that rank:sheet wrote (every row rated 0, 1 or 2) and appends its rows to --into,
 * which keeps its format, so the git diff shows only the new entries. A row left null, a pair already rated, or a pair
 * listed twice stops the merge and nothing is written.
 *
 * Options: --from <filled-in template> --into <ratings file, default ../eval/rank_relevance.json>
 * Exit codes: 0 merged, 3 invalid input (nothing written).
 */
import { parseArgs } from "node:util";

import { runRankMerge } from "@/lib/rank/rank-eval-run";
import { finish, nodeDeps } from "@/lib/scoring-node";

async function main(): Promise<void> {
  const { values } = parseArgs({
    options: {
      from: { type: "string" },
      into: { type: "string", default: "../eval/rank_relevance.json" },
    },
    strict: true,
  });
  if (!values.from) {
    console.error("Cannot continue: --from <filled-in rank_ratings_template.json> is required.");
    process.exitCode = 3;
    return;
  }
  finish(await runRankMerge({ from: values.from, into: values.into }, nodeDeps()));
}

main().catch((e: unknown) => {
  // The name only: a message could carry text from a paper.
  console.error(`Cannot continue: internal error (${e instanceof Error ? e.name : "unknown"}); nothing was merged.`);
  process.exitCode = 3;
});
