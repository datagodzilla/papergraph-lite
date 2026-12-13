/**
 * eval:search:weekly - the weekly live search run (SPEC-029 D3, D6).
 *
 *   npm run eval:search:weekly
 *
 * Runs the same live search score as `score:search` with today's questions and relevance file, and writes the
 * result to ../eval/weekly/. A threshold miss is a result to chart, not a broken run, so only a threshold miss
 * (exit 1) or invalid input (exit 3) fails the job; pass (0) and incomplete (2) succeed.
 */
import { runSearchScoring } from "@/lib/scoring-run";
import { nodeDeps } from "@/lib/scoring-node";

import { WEEKLY_DIR } from "./weekly-dir";

export { WEEKLY_DIR };

/** Maps the score exit code to the job's: pass and incomplete are 0, a threshold miss and invalid input are 1. */
export function mapWeeklyExit(code: 0 | 1 | 2 | 3): 0 | 1 {
  return code === 0 || code === 2 ? 0 : 1;
}

async function main(): Promise<void> {
  const outcome = await runSearchScoring(
    { questionsPath: "../eval/questions.json", relevancePath: "../eval/relevance.json", outDir: WEEKLY_DIR },
    nodeDeps(),
  );
  for (const line of outcome.lines) console.log(line);
  process.exitCode = mapWeeklyExit(outcome.exitCode);
}

if (/search-weekly\.[cm]?[jt]s$/.test(process.argv[1] ?? "")) {
  main().catch((e: unknown) => {
    // The name only: a message could carry text from a paper.
    console.error(`Weekly search run failed: internal error (${e instanceof Error ? e.name : "unknown"}); no file was written.`);
    process.exitCode = 1;
  });
}
