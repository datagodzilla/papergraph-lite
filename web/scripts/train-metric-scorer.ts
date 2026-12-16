/**
 * train:metric-scorer - trains the metric scorer and scores three held-out rotations (SPEC-033 D1, D3, D5).
 *
 *   npm run train:metric-scorer
 *     Fetches the 90 development abstracts' records from PubMed once. For each development set (dev1, dev2,
 *     dev3) it trains on the other two and scores the held-out set, then trains on all three and writes the
 *     weights the page ships. Prints one line per rotation: precision, recall, met or missed, kinds fired,
 *     and the sha256 of the final weights object.
 *
 * Options (defaults in brackets):
 *   --labels <file>        repeat three times, dev1 dev2 dev3 in order
 *                          [../eval/metric_labels.json ../eval/metric_labels_test.json ../eval/metric_labels_test3.json]
 *   --test4-pmids <file>   the frozen test list, read only to refuse overlap [../eval/metric_test4_pmids.json]
 *   --out-dir <folder>     where the three result files go [../eval/results]
 *   --weights <file>       where the final weights go [lib/evidence/metric-scorer-weights.json]
 *
 * Outputs: train-metrics-heldout-<dev1|dev2|dev3>-<stamp>.json in --out-dir (PMIDs, kinds, values, units, numbers,
 * names and hashes only; no text), and the weights file.
 * Exit codes: 0 every rotation meets the D5 bar (precision >= 0.97, recall >= 0.75), 1 a rotation missed it
 * (files and weights are still written), 2 PubMed returned no record for a labelled PMID (still written),
 * 3 invalid input, a labels path or PMID from test4, overlapping sets, or PubMed unreachable (nothing written).
 */
import { parseArgs } from "node:util";

import { runTrainMetricScorer } from "@/lib/train-run";
import { finish, nodeDeps } from "@/lib/scoring-node";

const DEFAULT_LABELS = ["../eval/metric_labels.json", "../eval/metric_labels_test.json", "../eval/metric_labels_test3.json"];

async function main(): Promise<void> {
  const { values } = parseArgs({
    options: {
      labels: { type: "string", multiple: true },
      "test4-pmids": { type: "string", default: "../eval/metric_test4_pmids.json" },
      "out-dir": { type: "string", default: "../eval/results" },
      weights: { type: "string", default: "lib/evidence/metric-scorer-weights.json" },
    },
    strict: true,
  });
  const labels = values.labels && values.labels.length > 0 ? values.labels : DEFAULT_LABELS;
  if (labels.length !== 3) {
    console.error("Cannot train: give --labels three times (dev1, dev2, dev3), or none for the defaults.");
    process.exitCode = 3;
    return;
  }
  finish(
    await runTrainMetricScorer(
      { labelsPaths: [labels[0], labels[1], labels[2]], test4PmidsPath: values["test4-pmids"], outDir: values["out-dir"], weightsPath: values.weights },
      nodeDeps(),
    ),
  );
}

main().catch((e: unknown) => {
  // The name only: a message could carry text from a paper.
  console.error(`Cannot train: internal error (${e instanceof Error ? e.name : "unknown"}); nothing was written.`);
  process.exitCode = 3;
});
