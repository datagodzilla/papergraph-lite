// Pure helpers for e2e/metrics-live/run.spec.ts (SPEC-031 D6, D7; T6-R1). Nothing here touches a browser or the network.

/** Each set's labels file, and so its PMIDs. */
export const LABEL_FILES: Record<string, string> = {
  dev1: "metric_labels.json",
  dev2: "metric_labels_test.json",
  dev3: "metric_labels_test3.json",
  test4: "metric_labels_test4.json",
};

/**
 * The set to run, or a clear error. test4 is the held-out gate set (SPEC-031 D6): no extractor runs on it until the one
 * gate run, so it needs METRICS_GATE_RUN=1 as well. Own keys only: "constructor" is not a set.
 */
export function chooseSet(env: Record<string, string | undefined>): string {
  const set = env.METRICS_SET ?? "";
  if (!Object.hasOwn(LABEL_FILES, set)) throw new Error(`METRICS_SET must be one of ${Object.keys(LABEL_FILES).join(", ")}; got "${set}"`);
  if (set === "test4" && env.METRICS_GATE_RUN !== "1") {
    throw new Error("METRICS_SET=test4 is the one gate run (SPEC-031 D6): set METRICS_GATE_RUN=1 as well, only when the owner says to run the gate");
  }
  return set;
}
