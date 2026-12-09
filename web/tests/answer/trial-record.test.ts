import { afterEach, describe, expect, it, vi } from "vitest";
import path from "node:path";

import trial from "../fixtures/answer_trial.json";
import { cacheDir, harnessPort, runLogPath } from "../../e2e/model-trial/paths";
import { ANSWER_TIMEOUT_S } from "../../lib/config";
import { ModelError } from "../../lib/answer/model";
import { buildModelRecord, errorCode, outerErrorCode, RESUME_LIMIT, shouldResume, buildResults, cacheWord, errorDetail, LOAD_DEADLINE_MS, PER_MODEL_DEADLINE_MS, PER_MODEL_TIMEOUT_MS, questionDeadlineMs, mergeRecords, modelsFrom, originOf, sumBytes, unknownIds, withDeadline } from "../../e2e/model-trial/record";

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

describe("stage deadlines", () => {
  it("gives a question its own timeout plus a minute, and a load thirty minutes", () => {
    expect(questionDeadlineMs(90)).toBe(150_000);
    expect(LOAD_DEADLINE_MS).toBe(30 * 60_000);
  });
  it("keeps the model deadline and the test timeout above the worst case: load plus one deadline per question", () => {
    const worst = LOAD_DEADLINE_MS + trial.questions.length * questionDeadlineMs(ANSWER_TIMEOUT_S);
    expect(worst).toBe(45 * 60_000);
    expect(PER_MODEL_DEADLINE_MS).toBe(50 * 60_000);
    expect(PER_MODEL_TIMEOUT_MS).toBe(55 * 60_000);
    expect(PER_MODEL_DEADLINE_MS).toBeGreaterThan(worst);
    expect(PER_MODEL_TIMEOUT_MS).toBeGreaterThan(PER_MODEL_DEADLINE_MS);
  });
  it("records a hang as a fixed code", async () => {
    vi.useFakeTimers();
    try {
      for (const name of ["LoadTimeout", "QuestionHang"]) {
        const caught = withDeadline(new Promise<never>(() => {}), 1000, name).catch((e: unknown) => e);
        await vi.advanceTimersByTimeAsync(1000);
        expect(errorCode(await caught)).toBe(name);
      }
    } finally {
      vi.useRealTimers();
    }
  });
});

describe("errorDetail", () => {
  it("gives name, message and the first stack lines", () => {
    const e = new TypeError("boom");
    e.stack = "TypeError: boom\n    at a (x.js:1)\n    at b (x.js:2)\n    at c (x.js:3)\n    at d (x.js:4)";
    expect(errorDetail(e, 2)).toBe("TypeError: boom\n    at a (x.js:1)\n    at b (x.js:2)");
  });
  it("handles errors with no stack and values that are not errors", () => {
    const e = new Error("m");
    e.stack = undefined;
    expect(errorDetail(e)).toBe("Error: m");
    expect(errorDetail("plain")).toBe("non-error: plain");
  });
});

describe("cache state", () => {
  it("maps hasModelInCache to a fixed word", () => {
    expect(cacheWord(true)).toBe("warm");
    expect(cacheWord(false)).toBe("cold");
    expect(cacheWord(null)).toBe("unknown");
  });
  it("is recorded on success and on error records, and absent when not known to the caller", () => {
    const ok = {
      model_id: "m", load_seconds: 1, questions: 2, readable: 2, passed: 1, chars_per_second: 5, failed: [null, "declined"],
      cache: "warm" as const,
    };
    expect(buildModelRecord(ok, [], 0, "http://x")).toMatchObject({ cache: "warm" });
    expect(buildModelRecord({ model_id: "m", error: "LoadTimeout", cache: "cold" }, [], 0, "http://x")).toMatchObject({ cache: "cold", error: "LoadTimeout" });
    expect(buildModelRecord({ model_id: "m", error: "Error" }, [], 0, "http://x")).not.toHaveProperty("cache");
  });
});

describe("paths", () => {
  it("uses MODEL_TRIAL_CACHE_DIR when set, else a fixed folder under the temp dir", () => {
    expect(cacheDir("/data/cache", "/tmp/x")).toBe("/data/cache");
    expect(cacheDir(undefined, "/tmp/x")).toBe("/tmp/x/papergraph-model-trial-cache");
    expect(cacheDir("", "/tmp/x")).toBe("/tmp/x/papergraph-model-trial-cache");
  });
  it("uses a fixed harness port so the browser's cache origin is the same on every run", () => {
    expect(harnessPort(undefined)).toBe(harnessPort(undefined));
    expect(harnessPort(undefined)).toBeGreaterThan(1024);
    expect(harnessPort("52000")).toBe(52000);
    expect(harnessPort("junk")).toBe(harnessPort(undefined));
  });
});

// Regression, ISSUE-017: a page that crashed or closed under page.evaluate was recorded as a bare "Error".
describe("outerErrorCode (regression: ISSUE-017 bare Error)", () => {
  const closedErr = new Error("page.evaluate: Target page, context or browser has been closed");
  it("names a crashed page PageCrash", () => {
    expect(outerErrorCode(closedErr, { crashed: true, closed: true, navigated: false })).toBe("PageCrash");
  });
  it("names a page closed before the trial finished PageClosed", () => {
    expect(outerErrorCode(closedErr, { crashed: false, closed: true, navigated: false })).toBe("PageClosed");
  });
  it("names a page that navigated away under the trial PageNavigated (log: Execution context was destroyed)", () => {
    const nav = new Error("page.evaluate: Execution context was destroyed, most likely because of a navigation.");
    expect(outerErrorCode(nav, { crashed: false, closed: false, navigated: true })).toBe("PageNavigated");
    expect(outerErrorCode(nav, { crashed: true, closed: false, navigated: true })).toBe("PageCrash");
  });
  it("falls back to errorCode when the page is still open", () => {
    const t = new Error("slow");
    t.name = "TrialTimeout";
    expect(outerErrorCode(t, { crashed: false, closed: false, navigated: false })).toBe("TrialTimeout");
    expect(outerErrorCode(new Error("x"), { crashed: false, closed: false, navigated: false })).toBe("Error");
  });
});

describe("runLogPath", () => {
  it("is one fixed file under the temp dir, outside the repository", () => {
    expect(runLogPath("/tmp/x")).toBe(path.join("/tmp/x", "papergraph-model-trial-last-run.log"));
  });
});

// Regression, ISSUE-017: the trial page was reloaded or closed mid-download (PageNavigated, PageClosed). The weights
// fetched so far stay in the browser cache, so the trial reopens the page and loads again, a bounded number of times.
describe("shouldResume (regression: ISSUE-017 page lost mid-download)", () => {
  it("allows three resumes", () => {
    expect(RESUME_LIMIT).toBe(3);
  });
  it("resumes after the page navigated, closed or crashed, while resumes remain", () => {
    expect(shouldResume("PageNavigated", 0)).toBe(true);
    expect(shouldResume("PageClosed", 2)).toBe(true);
    expect(shouldResume("PageCrash", 1)).toBe(true);
  });
  it("stops at the limit", () => {
    expect(shouldResume("PageClosed", 3)).toBe(false);
  });
  it("never resumes other failures", () => {
    for (const code of ["LoadTimeout", "TrialTimeout", "Error", "load_failed", "unknown"]) expect(shouldResume(code, 0)).toBe(false);
  });
});

describe("buildModelRecord resumes", () => {
  it("records how many times the page was reopened, and only when it was", () => {
    const fail = { model_id: "m", error: "PageClosed", resumes: 3 };
    expect(buildModelRecord(fail, [], 0, "http://127.0.0.1:1").resumes).toBe(3);
    expect("resumes" in buildModelRecord({ model_id: "m", error: "PageClosed" }, [], 0, "http://127.0.0.1:1")).toBe(false);
  });
});
