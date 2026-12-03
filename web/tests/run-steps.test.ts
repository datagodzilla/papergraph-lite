import { describe, expect, it } from "vitest";

import type { SearchOutcome } from "@/lib/graph";
import { stepsFor } from "@/lib/run-steps";

const t = (...names: string[]) => names.map((name, i) => ({ name, ms: i + 1 })) as never;
const ALL = ["input_guard", "build_query", "search", "fetch", "rank", "extract"];

describe("stepsFor (R22)", () => {
  it("an ok run has one step per node, with check results as codes", () => {
    const steps = stepsFor({ status: "ok", timings: t(...ALL) } as unknown as SearchOutcome);
    expect(steps.map((s) => s.name)).toEqual(ALL);
    expect(steps.map((s) => s.code)).toEqual(["pass", "ok", "ok", "ok", "ok", "ok"]);
    expect(steps.map((s) => s.ms)).toEqual([1, 2, 3, 4, 5, 6]);
  });

  it("a phi, empty or scope stop puts the reason on input_guard", () => {
    for (const reason of ["phi", "empty", "scope"] as const) {
      const steps = stepsFor({ status: "stopped", reason, message: "x", timings: t("input_guard") });
      expect(steps).toEqual([{ name: "input_guard", ms: 1, code: reason }]);
    }
  });

  it("a no_topic stop passes input_guard and fails build_query", () => {
    const steps = stepsFor({ status: "stopped", reason: "no_topic", message: "x", timings: t("input_guard", "build_query") });
    expect(steps.map((s) => s.code)).toEqual(["pass", "no_topic"]);
  });

  it("a PubMed failure puts pubmed_unavailable on the last node", () => {
    const steps = stepsFor({ status: "error", code: "pubmed_unavailable", timings: t("input_guard", "build_query", "search", "fetch") });
    expect(steps.map((s) => s.code)).toEqual(["pass", "ok", "ok", "pubmed_unavailable"]);
  });

  it("every name and code is a short code word", () => {
    const steps = stepsFor({ status: "ok", timings: t(...ALL) } as unknown as SearchOutcome);
    for (const s of steps) {
      expect(s.name).toMatch(/^[a-z0-9_]{1,40}$/);
      expect(s.code).toMatch(/^[a-z0-9_]{1,40}$/);
    }
  });
});
