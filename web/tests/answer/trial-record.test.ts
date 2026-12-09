import { afterEach, describe, expect, it, vi } from "vitest";

import { ModelError } from "../../lib/answer/model";
import { buildModelRecord, errorCode, buildResults, mergeRecords, modelsFrom, originOf, sumBytes, unknownIds, withDeadline } from "../../e2e/model-trial/record";

describe("errorCode", () => {
  it("uses the ModelError code", () => {
    expect(errorCode(new ModelError("out_of_memory", "free text that must not leak"))).toBe("out_of_memory");
    expect(errorCode(new ModelError("no_webgpu"))).toBe("no_webgpu");
  });
  it("uses the name of any other error, never its message", () => {
    const e = new Error("secret words");
    e.name = "ContextWindowSizeExceededError";
    expect(errorCode(e)).toBe("ContextWindowSizeExceededError");
    expect(errorCode(new TypeError("x"))).toBe("TypeError");
  });
  it("falls back to fixed words", () => {
    expect(errorCode("a string")).toBe("unknown");
    const odd = new Error("x");
    odd.name = "has spaces and text";
    expect(errorCode(odd)).toBe("Error");
  });
});

describe("sumBytes", () => {
  it("adds sizes and ignores missing, negative and non-finite values", () => {
    expect(sumBytes([100, 250, -1, null, undefined, Number.NaN, 0])).toBe(350);
    expect(sumBytes([])).toBe(0);
  });
});

describe("unknownIds", () => {
  it("returns the ids that are not in the package list", () => {
    expect(unknownIds(["a", "b", "c"], ["a", "c"])).toEqual(["b"]);
    expect(unknownIds(["a"], ["a"])).toEqual([]);
  });
});

describe("buildModelRecord", () => {
  const outcome = {
    model_id: "m1",
    load_seconds: 12.5,
    questions: 6,
    readable: 5,
    passed: 3,
    chars_per_second: 40.2,
    failed: [null, "number", "generate_error:DeviceLostError", null, null, "unreadable"],
  };
  it("builds a result record with shares, bytes in MB and sorted origins", () => {
    const rec = buildModelRecord(outcome, ["https://huggingface.co", "http://127.0.0.1:5"], 3_000_000_000, "http://127.0.0.1:5");
    expect(rec).toMatchObject({
      model_id: "m1",
      load_seconds: 12.5,
      readable_share: 5 / 6,
      pass_all_checks_share: 3 / 6,
      transferred_bytes: 3_000_000_000,
      transferred_mb: 3000,
      request_origins: ["https://huggingface.co", "local harness server"],
    });
    expect(rec).not.toHaveProperty("error");
  });
  it("adds attempts per question and the share that passed on the first attempt when given", () => {
    const rec = buildModelRecord(
      { ...outcome, failed: [null, null, "declined", null, "held_back:number", null], attempts: [1, 2, 2, 1, 2, 0] },
      [],
      0,
      "http://x",
    );
    expect(rec).toMatchObject({ attempts: [1, 2, 2, 1, 2, 0], first_try_pass_share: 2 / 6 });
  });
  it("builds an error record from a fixed code, keeping the origins and bytes seen", () => {
    const rec = buildModelRecord({ model_id: "m2", error: "out_of_memory" }, ["https://huggingface.co"], 12, "http://x");
    expect(rec).toEqual({
      model_id: "m2",
      error: "out_of_memory",
      transferred_bytes: 12,
      transferred_mb: 0,
      request_origins: ["https://huggingface.co"],
    });
  });
});

describe("mergeRecords", () => {
  it("adds a new model after the existing ones", () => {
    expect(mergeRecords([{ model_id: "a" }], { model_id: "b" })).toEqual([{ model_id: "a" }, { model_id: "b" }]);
  });
  it("replaces an existing model in place, so the latest record per model wins", () => {
    const out = mergeRecords([{ model_id: "a", error: "x" }, { model_id: "b" }], { model_id: "a", load_seconds: 3 });
    expect(out).toEqual([{ model_id: "a", load_seconds: 3 }, { model_id: "b" }]);
  });
  it("does not change its input", () => {
    const existing = [{ model_id: "a" }];
    mergeRecords(existing, { model_id: "b" });
    expect(existing).toEqual([{ model_id: "a" }]);
  });
});

describe("withDeadline", () => {
  afterEach(() => vi.useRealTimers());
  it("rejects with an error of the given name when the promise is still pending at the deadline", async () => {
    vi.useFakeTimers();
    const never = new Promise<string>(() => {});
    const raced = withDeadline(never, 1000, "TrialTimeout");
    const caught = raced.catch((e: unknown) => e);
    await vi.advanceTimersByTimeAsync(1000);
    const err = (await caught) as Error;
    expect(err.name).toBe("TrialTimeout");
    expect(errorCode(err)).toBe("TrialTimeout");
  });
  it("returns the value and clears its timer when the promise settles first", async () => {
    vi.useFakeTimers();
    await expect(withDeadline(Promise.resolve("ok"), 1000, "TrialTimeout")).resolves.toBe("ok");
    expect(vi.getTimerCount()).toBe(0);
  });
  it("passes a rejection through and clears its timer", async () => {
    vi.useFakeTimers();
    await expect(withDeadline(Promise.reject(new Error("boom")), 1000, "TrialTimeout")).rejects.toThrow("boom");
    expect(vi.getTimerCount()).toBe(0);
  });
});

describe("originOf", () => {
  it("keeps the origin and drops the path and query", () => {
    expect(originOf("https://huggingface.co/mlc-ai/some-model/resolve/main/x.bin?download=true")).toBe("https://huggingface.co");
    expect(originOf("http://127.0.0.1:5173/assets/a.js")).toBe("http://127.0.0.1:5173");
  });
  it("keeps only the scheme for URLs with no origin", () => {
    expect(originOf("blob:https://huggingface.co/abc")).toBe("https://huggingface.co");
    expect(originOf("data:text/plain;base64,AAAA")).toBe("data:");
  });
});

describe("modelsFrom", () => {
  it("returns the models array of a parsed results file", () => {
    expect(modelsFrom({ models: [{ model_id: "a" }] })).toEqual([{ model_id: "a" }]);
  });
  it("treats anything that is not an object with a models array as empty", () => {
    for (const bad of [null, undefined, 5, "x", [], {}, { models: "x" }, { models: { a: 1 } }]) {
      expect(modelsFrom(bad)).toEqual([]);
    }
  });
  it("drops entries that are not objects, so mergeRecords cannot throw", () => {
    expect(modelsFrom({ models: [{ model_id: "a" }, null, 3] })).toEqual([{ model_id: "a" }]);
  });
});

describe("buildResults", () => {
  it("pins the pipeline and the evidence the model saw, so v1 and v2 files can be told apart", () => {
    const out = buildResults("2026-12-08T15:00:00.000Z", "0.2.89", 6, [{ model_id: "a" }]);
    expect(out).toEqual({
      script: "model-trial",
      pipeline: "runAnswer",
      evidence: "first_3_per_paper_fixture_order",
      date: "2026-12-08T15:00:00.000Z",
      web_llm_version: "0.2.89",
      questions: 6,
      models: [{ model_id: "a" }],
    });
  });
});
