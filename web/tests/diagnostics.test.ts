// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { MAX_RUNS, STORAGE_KEY, clear, exportJson, list, record, type RunLog } from "@/lib/diagnostics";

const run = (n: number, extra: Record<string, unknown> = {}): RunLog =>
  ({
    at: new Date(Date.UTC(2026, 0, 1, 0, 0, n)).toISOString(),
    steps: [{ name: "run_search", ms: n, code: "ok" }],
    resultCount: n,
    ...extra,
  }) as RunLog;

beforeEach(() => localStorage.clear());
afterEach(() => vi.unstubAllGlobals());

describe("diagnostics (AC10)", () => {
  it("starts empty", () => {
    expect(list()).toEqual([]);
  });

  it("keeps runs in order, oldest first", () => {
    record(run(1));
    record(run(2));
    expect(list().map((r) => r.resultCount)).toEqual([1, 2]);
  });

  it("the 51st run removes the oldest", () => {
    expect(MAX_RUNS).toBe(50);
    for (let i = 1; i <= 51; i++) record(run(i));
    const runs = list();
    expect(runs).toHaveLength(50);
    expect(runs[0].resultCount).toBe(2);
    expect(runs[49].resultCount).toBe(51);
  });

  it("never saves question, query or any extra field, nested or not", () => {
    const dirty = run(1, { question: "zebra-phrase-123", query: "zebra[tiab]", abstract: "secret text" });
    (dirty.steps[0] as Record<string, unknown>).detail = "zebra-phrase-123";
    record(dirty);
    const stored = localStorage.getItem(STORAGE_KEY) ?? "";
    expect(stored).not.toContain("zebra");
    expect(stored).not.toContain("secret");
    expect(Object.keys(list()[0]).sort()).toEqual(["at", "resultCount", "steps"]);
    expect(Object.keys(list()[0].steps[0]).sort()).toEqual(["code", "ms", "name"]);
    expect(exportJson()).not.toContain("zebra");
  });

  it("a code that is not a short code word is not saved as written", () => {
    record({ at: run(1).at, steps: [{ name: "run_search", ms: 1, code: "my question about asthma" }], resultCount: 0 });
    expect(localStorage.getItem(STORAGE_KEY)).not.toContain("asthma");
  });

  it("bad saved data gives an empty list", () => {
    for (const bad of ["not json", "{}", "42", "null", '[1,"x",null]', '[{"at":1}]']) {
      localStorage.setItem(STORAGE_KEY, bad);
      expect(list()).toEqual([]);
    }
  });

  it("recording over bad saved data starts fresh", () => {
    localStorage.setItem(STORAGE_KEY, "garbage");
    record(run(7));
    expect(list().map((r) => r.resultCount)).toEqual([7]);
  });

  it("exportJson is valid JSON with the saved runs", () => {
    record(run(3));
    expect(JSON.parse(exportJson())).toEqual(list());
  });

  it("clear removes everything", () => {
    record(run(1));
    clear();
    expect(list()).toEqual([]);
  });

  it("nothing throws when storage is blocked", () => {
    const blocked = {
      getItem: () => {
        throw new Error("blocked");
      },
      setItem: () => {
        throw new Error("blocked");
      },
      removeItem: () => {
        throw new Error("blocked");
      },
    };
    vi.stubGlobal("localStorage", blocked);
    expect(() => record(run(1))).not.toThrow();
    expect(list()).toEqual([]);
    expect(JSON.parse(exportJson())).toEqual([]);
    expect(() => clear()).not.toThrow();
  });

  it("nothing throws when localStorage itself is missing or its getter throws", () => {
    vi.stubGlobal("localStorage", undefined);
    expect(() => record(run(1))).not.toThrow();
    expect(list()).toEqual([]);
    vi.unstubAllGlobals();
    Object.defineProperty(window, "localStorage", {
      configurable: true,
      get() {
        throw new Error("SecurityError");
      },
    });
    expect(() => record(run(1))).not.toThrow();
    expect(list()).toEqual([]);
  });
});
