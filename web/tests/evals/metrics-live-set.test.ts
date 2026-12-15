// SPEC-031 D6, D7 (M5 Task 6, T6-R1): which labelled set the live metric run may use. Test4 is held out for the one gate run.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { LABEL_FILES, chooseSet } from "../../e2e/metrics-live/set";

describe("chooseSet", () => {
  it("accepts dev1, dev2 and dev3", () => {
    for (const s of ["dev1", "dev2", "dev3"]) expect(chooseSet({ METRICS_SET: s })).toBe(s);
  });
  it("test4 without METRICS_GATE_RUN=1 throws, naming the gate", () => {
    expect(() => chooseSet({ METRICS_SET: "test4" })).toThrow(/METRICS_GATE_RUN=1/);
    expect(() => chooseSet({ METRICS_SET: "test4", METRICS_GATE_RUN: "0" })).toThrow(/gate/);
  });
  it("test4 with METRICS_GATE_RUN=1 passes", () => {
    expect(chooseSet({ METRICS_SET: "test4", METRICS_GATE_RUN: "1" })).toBe("test4");
  });
  it("an unknown or missing set name throws, including names every object inherits", () => {
    for (const s of ["dev9", "", "constructor", "__proto__", "toString", "hasOwnProperty"]) {
      expect(() => chooseSet({ METRICS_SET: s }), s).toThrow(/METRICS_SET must be one of/);
    }
    expect(() => chooseSet({})).toThrow(/METRICS_SET must be one of/);
  });
  it("maps each set to its labels file", () => {
    expect(LABEL_FILES).toEqual({
      dev1: "metric_labels.json",
      dev2: "metric_labels_test.json",
      dev3: "metric_labels_test3.json",
      test4: "metric_labels_test4.json",
    });
  });
  it("the live spec uses this module and keeps no copy of the check", () => {
    const spec = readFileSync(join(process.cwd(), "e2e", "metrics-live", "run.spec.ts"), "utf8");
    expect(spec).toMatch(/from "\.\/set"/);
    expect(spec).toContain("chooseSet(process.env)");
    expect(spec).not.toMatch(/function chooseSet|const LABEL_FILES/);
  });
});
