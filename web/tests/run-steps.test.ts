import { describe, expect, it } from "vitest";

import type { AnswerOutcome, SearchOutcome } from "@/lib/graph";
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

describe("stepsFor: answer outcomes (T-022)", () => {
  const A = ["select_evidence", "generate", "verify", "output_guard"];
  const run = (o: unknown) => stepsFor(o as AnswerOutcome);

  it("an answered run is ok on every node", () => {
    expect(run({ status: "answered", claims: [], timings: t(...A) }).map((s) => s.code)).toEqual(["ok", "ok", "ok", "ok"]);
  });

  it("an answered run that needed a retry shows retry on the first attempt", () => {
    const steps = run({ status: "answered", claims: [], timings: t("select_evidence", "generate", "verify", "generate", "verify", "output_guard") });
    expect(steps.map((s) => s.code)).toEqual(["ok", "ok", "retry", "ok", "ok", "ok"]);
  });

  it("no evidence puts not_enough_evidence on select_evidence", () => {
    expect(run({ status: "not_enough_evidence", timings: t("select_evidence") })).toEqual([
      { name: "select_evidence", ms: 1, code: "not_enough_evidence" },
    ]);
  });

  it("a model that says not enough ends on generate with that code", () => {
    expect(run({ status: "not_enough_evidence", timings: t("select_evidence", "generate") }).map((s) => s.code)).toEqual([
      "ok",
      "not_enough_evidence",
    ]);
  });

  it("a held-back run marks the failed first attempt retry and the last node with the check", () => {
    const steps = run({ status: "held_back", check: "citation", timings: t("select_evidence", "generate", "verify", "generate", "verify") });
    expect(steps.map((s) => s.code)).toEqual(["ok", "ok", "retry", "ok", "citation"]);
    const out = run({ status: "held_back", check: "output", timings: t(...A, "generate", "verify", "output_guard") });
    expect(out.map((s) => s.code)).toEqual(["ok", "ok", "ok", "retry", "ok", "ok", "output"]);
  });

  it("a model error puts its code on the last node", () => {
    expect(run({ status: "model_error", code: "timeout", timings: t("select_evidence", "generate") }).map((s) => s.code)).toEqual([
      "ok",
      "timeout",
    ]);
    expect(
      run({ status: "model_error", code: "unreadable", timings: t("select_evidence", "generate", "generate") }).map((s) => s.code),
    ).toEqual(["ok", "retry", "unreadable"]);
  });

  // ISSUE-019: run 2 showed 8 of 9 first drafts failing verify, but not which check failed them.
  it("names the failed check of each retried attempt when the outcome lists it", () => {
    const held = run({ status: "held_back", check: "grounding", retried: ["grounding"], timings: t("select_evidence", "generate", "verify", "generate", "verify") });
    expect(held.map((s) => s.code)).toEqual(["ok", "ok", "retry_grounding", "ok", "grounding"]);
    const unreadable = run({ status: "model_error", code: "unreadable", retried: ["unreadable"], timings: t("select_evidence", "generate", "generate") });
    expect(unreadable.map((s) => s.code)).toEqual(["ok", "retry_unreadable", "unreadable"]);
    const answered = run({ status: "answered", claims: [], retried: ["citation"], timings: t("select_evidence", "generate", "verify", "generate", "verify", "output_guard") });
    expect(answered.map((s) => s.code)).toEqual(["ok", "ok", "retry_citation", "ok", "ok", "ok"]);
    for (const s of [...held, ...unreadable, ...answered]) expect(s.code).toMatch(/^[a-z0-9_]{1,40}$/);
  });

  it("every name and code is a short code word", () => {
    for (const s of run({ status: "held_back", check: "number", timings: t(...A) })) {
      expect(s.name).toMatch(/^[a-z0-9_]{1,40}$/);
      expect(s.code).toMatch(/^[a-z0-9_]{1,40}$/);
    }
  });
});
