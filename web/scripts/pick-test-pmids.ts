/**
 * pick:test-pmids - picks and freezes the test PMIDs for the M1 metric gate (SPEC-010 D2).
 *
 *   npm run pick:test-pmids                     # writes ../eval/metric_test_pmids.json (30 PMIDs, round-robin)
 *   npm run pick:test-pmids -- --force          # replace an existing frozen list (refused otherwise)
 *   npm run pick:test-pmids -- --exclude-pmids ../eval/metric_test_pmids.json --out ../eval/metric_test3_pmids.json
 *                                               # the third set: skips the development labels and the second set (SPEC-011 D6)
 *
 * Options: --search <file> --dev-labels <file> --exclude-pmids <file> (repeatable) --out <file> --total <n> --force
 * Reads only the PMIDs of the development labels and the "pmids" list of each --exclude-pmids file. Prints only PMIDs and counts.
 * Exit codes: 0 written, 2 incomplete (fewer than --total PMIDs pass), 3 invalid input, file exists, or PubMed unreachable.
 */
import { parseArgs } from "node:util";

import { runPickTestPmids } from "@/lib/pick-test-pmids";
import { finish, nodePickDeps } from "@/lib/scoring-node";

async function main(): Promise<void> {
  const { values } = parseArgs({
    options: {
      search: { type: "string", default: "../eval/results/score-search-2026-12-04T02-46-54Z.json" },
      "dev-labels": { type: "string", default: "../eval/metric_labels.json" },
      "exclude-pmids": { type: "string", multiple: true, default: [] },
      out: { type: "string", default: "../eval/metric_test_pmids.json" },
      total: { type: "string", default: "30" },
      force: { type: "boolean", default: false },
    },
    strict: true,
  });
  finish(
    await runPickTestPmids(
      {
        searchPath: values.search,
        devLabelsPath: values["dev-labels"],
        outPath: values.out,
        total: Number(values.total),
        force: values.force,
        excludePmidsPaths: values["exclude-pmids"],
      },
      nodePickDeps(),
    ),
  );
}

main().catch((e: unknown) => {
  // The name only: a message could carry text from a paper.
  console.error(`Cannot pick: internal error (${e instanceof Error ? e.name : "unknown"}); nothing was written.`);
  process.exitCode = 3;
});
