/**
 * score:metrics - the M1 metric score (SPEC-001 §6).
 *
 *   npm run score:metrics                       # fetches the labelled PMIDs from PubMed, extracts metrics
 *                                               # with the app's own code, and scores them against the labels
 *   npm run score:metrics -- --records-xml <efetch.xml>
 *                                               # offline: read the records from a saved efetch file
 *
 *   npm run score:metrics -- --found <metrics-found-*.json>
 *                                               # scores the values a live metric run found with the browser model
 *                                               # (SPEC-031 D7); nothing is fetched, the scoring rules are unchanged
 *
 * Options: --labels <file> --records-xml <file> --found <file> --out-dir <folder> --pmids <file>
 *   --pmids names the frozen PMID list; it is only hashed. The run prints and saves the sha256 of the label file
 *   and of the PMID list (SPEC-011 D7). A missing --pmids file is exit 3.
 * Exit codes: 0 pass, 1 threshold missed, 2 incomplete, 3 invalid input or PubMed unreachable.
 */
import { parseArgs } from "node:util";

import { runMetricsScoring } from "@/lib/scoring-run";
import { finish, nodeDeps } from "@/lib/scoring-node";

async function main(): Promise<void> {
  const { values } = parseArgs({
    options: {
      labels: { type: "string", default: "../eval/metric_labels.json" },
      "records-xml": { type: "string" },
      found: { type: "string" },
      "out-dir": { type: "string", default: "../eval/results" },
      pmids: { type: "string" },
    },
    strict: true,
  });
  finish(await runMetricsScoring({ labelsPath: values.labels, outDir: values["out-dir"], recordsXmlPath: values["records-xml"], pmidsPath: values.pmids, foundPath: values.found }, nodeDeps()));
}

main().catch((e: unknown) => {
  // The name only: a message could carry text from a paper.
  console.error(`Cannot score: internal error (${e instanceof Error ? e.name : "unknown"}); nothing was scored and no file was written.`);
  process.exitCode = 3;
});
