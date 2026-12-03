/**
 * score:search - the M1 search score (SPEC-001 §6).
 *
 *   npm run score:search                        # live run: searches Max's questions, saves the PMIDs,
 *                                               # lists the unrated top-5 papers
 *   npm run score:search -- --from ../eval/results/score-search-<time>.json
 *                                               # re-scores the SAME saved PMIDs with Max's ratings; no new search
 *
 * Options: --questions <file> --relevance <file> --from <saved results> --out-dir <folder>
 * Exit codes: 0 pass, 1 threshold missed, 2 incomplete, 3 invalid input.
 */
import { parseArgs } from "node:util";

import { runSearchScoring } from "@/lib/scoring-run";
import { finish, nodeDeps } from "@/lib/scoring-node";

async function main(): Promise<void> {
  const { values } = parseArgs({
    options: {
      questions: { type: "string", default: "../eval/questions.json" },
      relevance: { type: "string", default: "../eval/relevance.json" },
      from: { type: "string" },
      "out-dir": { type: "string", default: "../eval/results" },
    },
    strict: true,
  });
  finish(
    await runSearchScoring(
      { questionsPath: values.questions, relevancePath: values.relevance, from: values.from, outDir: values["out-dir"] },
      nodeDeps(),
    ),
  );
}

main().catch((e: unknown) => {
  // The name only: a message could carry text from a paper.
  console.error(`Cannot score: internal error (${e instanceof Error ? e.name : "unknown"}); nothing was scored and no file was written.`);
  process.exitCode = 3;
});
