// SPEC-027 D3 / K1 and M7: the shared MedCPT loader with its load budget, and the config that gates the switch on it.
// The loads here are fakes: nothing starts a worker or downloads a model.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { MEDCPT_DTYPE, MEDCPT_LOAD_TIMEOUT_S, MEDCPT_REVISION, medcptLoadTimeoutMsFor, medcptShownFor } from "@/lib/config";
import type { PairScorer } from "@/lib/rank/medcpt";
import { MedcptLoadTimeoutError, loadBudgetFromColdLoad, makeSharedLoader, type ScorerLoad } from "@/lib/rank/shared-loader";

const scorer = (n: number): PairScorer => async () => [n];

type Control = Parameters<ScorerLoad>[0];

/** A load that stays pending until the test settles it, and records every call. */
function controlledLoad() {
  const calls: { control: Control; resolve: (s: PairScorer) => void; reject: (e: Error) => void }[] = [];
  const load: ScorerLoad = (control) =>
    new Promise<PairScorer>((resolve, reject) => {
      calls.push({ control, resolve, reject });
    });
  return { load, calls };
}

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
});

describe("makeSharedLoader (SPEC-027 D3, K1, M7)", () => {
  it("two calls share one load", async () => {
    const { load, calls } = controlledLoad();
    const shared = makeSharedLoader(load, 1000);
    const a = shared();
    const b = shared();
    expect(calls).toHaveLength(1);
    calls[0].resolve(scorer(1));
    expect(await a).toBe(await b);
  });

  it("a rejected load is forgotten, so the next call loads again", async () => {
    const { load, calls } = controlledLoad();
    const shared = makeSharedLoader(load, 1000);
    const first = shared();
    calls[0].reject(new Error("network down"));
    await expect(first).rejects.toThrow("network down");
    void shared();
    expect(calls).toHaveLength(2);
  });

  it("a load that never finishes rejects with MedcptLoadTimeoutError at timeoutMs, not before, aborts its signal, and the next call starts a new load (AC3, K1)", async () => {
    const { load, calls } = controlledLoad();
    const shared = makeSharedLoader(load, 1000);
    const first = shared();
    let outcome: unknown = "pending";
    first.catch((e: unknown) => (outcome = e));
    await vi.advanceTimersByTimeAsync(999);
    expect(outcome).toBe("pending");
    expect(calls[0].control.signal.aborted).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    expect(outcome).toBeInstanceOf(MedcptLoadTimeoutError);
    expect(calls[0].control.signal.aborted).toBe(true);
    void shared();
    expect(calls).toHaveLength(2);
    expect(calls[1].control.signal.aborted).toBe(false);
  });

  it("on, off, on: a second call 500 ms later reuses the pending load and the timer still fires at 1000 ms from the first (Review Focus 1)", async () => {
    const { load, calls } = controlledLoad();
    const shared = makeSharedLoader(load, 1000);
    const first = shared();
    first.catch(() => undefined);
    await vi.advanceTimersByTimeAsync(500);
    const second = shared();
    second.catch(() => undefined);
    expect(calls).toHaveLength(1);
    expect(second).toBe(first);
    await vi.advanceTimersByTimeAsync(499);
    expect(calls[0].control.signal.aborted).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    expect(calls[0].control.signal.aborted).toBe(true);
    await expect(second).rejects.toBeInstanceOf(MedcptLoadTimeoutError);
  });

  it("a load that resolves after the timeout stays rejected, and the next call loads again (Review Focus 2)", async () => {
    const { load, calls } = controlledLoad();
    const shared = makeSharedLoader(load, 1000);
    const first = shared();
    first.catch(() => undefined);
    await vi.advanceTimersByTimeAsync(1000);
    calls[0].resolve(scorer(1)); // too late
    await expect(first).rejects.toBeInstanceOf(MedcptLoadTimeoutError);
    void shared();
    expect(calls).toHaveLength(2);
  });

  it("with timeoutMs null nothing times out", async () => {
    const { load, calls } = controlledLoad();
    const shared = makeSharedLoader(load, null);
    const first = shared();
    await vi.advanceTimersByTimeAsync(600_000);
    expect(calls[0].control.signal.aborted).toBe(false);
    calls[0].resolve(scorer(1));
    await expect(first).resolves.toBeTypeOf("function");
  });

  it("onCrash after a resolved load makes the next call load again; onCrash from a replaced load does not clear the newer one (M7)", async () => {
    const { load, calls } = controlledLoad();
    const shared = makeSharedLoader(load, 1000);
    const first = shared();
    calls[0].resolve(scorer(1));
    await first;
    expect(shared()).toBe(first); // cached while healthy
    calls[0].control.onCrash();
    const second = shared();
    expect(calls).toHaveLength(2);
    expect(second).not.toBe(first);
    calls[1].resolve(scorer(2));
    await second;
    calls[0].control.onCrash(); // the old worker reports late: it is a replaced load
    expect(shared()).toBe(second);
    expect(calls).toHaveLength(2);
  });
});

describe("loadBudgetFromColdLoad (SPEC-027 D3)", () => {
  it("rounds 4× up to the next 30 s", () => {
    expect(loadBudgetFromColdLoad(41_000)).toBe(180);
    expect(loadBudgetFromColdLoad(45_000)).toBe(180);
    expect(loadBudgetFromColdLoad(45_001)).toBe(210);
    expect(loadBudgetFromColdLoad(1)).toBe(30);
  });
});

describe("the load budget gates the switch (SPEC-027 D3)", () => {
  it("medcptShown is false when SHOW_MEDCPT is true but MEDCPT_LOAD_TIMEOUT_S is null, outside the eval build", () => {
    expect(medcptShownFor({ show: true, timeoutS: null, evalBuild: false })).toBe(false);
    expect(medcptShownFor({ show: true, timeoutS: 180, evalBuild: false })).toBe(true);
    expect(medcptShownFor({ show: false, timeoutS: 180, evalBuild: false })).toBe(false);
    expect(medcptShownFor({ show: false, timeoutS: null, evalBuild: true })).toBe(true);
  });

  it("medcptLoadTimeoutMs is null in the eval build", async () => {
    expect(medcptLoadTimeoutMsFor({ timeoutS: 180, evalBuild: true })).toBeNull();
    expect(medcptLoadTimeoutMsFor({ timeoutS: 180, evalBuild: false })).toBe(180_000);
    expect(medcptLoadTimeoutMsFor({ timeoutS: null, evalBuild: false })).toBeNull();
    vi.stubEnv("NEXT_PUBLIC_TEST_MEDCPT", "1");
    const cfg = await import("@/lib/config");
    expect(cfg.medcptEvalBuild()).toBe(true);
    expect(cfg.medcptLoadTimeoutMs()).toBeNull();
    expect(cfg.MEDCPT_LOAD_TIMEOUT_S).toBe(300); // set by SPEC-027 amendment A2; the eval build ignores it
  });
});

describe("the measured load budget (SPEC-027 D3, amendment A2)", () => {
  it("MEDCPT_LOAD_TIMEOUT_S equals loadBudgetFromColdLoad of the measured cold load", () => {
    // loadMs 70328 is from the cold run eval/results/rank-run-2026-12-13T00-42-31Z.json (SPEC-027 amendment A2).
    expect(MEDCPT_LOAD_TIMEOUT_S).toBe(loadBudgetFromColdLoad(70_328));
    expect(MEDCPT_LOAD_TIMEOUT_S).toBe(300);
  });
});

describe("the pinned MedCPT file (SPEC-027 D1)", () => {
  it("the fp16 file is pinned (SPEC-027 D1)", () => {
    expect(MEDCPT_DTYPE).toBe("fp16");
    expect(MEDCPT_REVISION).toMatch(/^[0-9a-f]{40}$/); // a commit, never a branch name
    expect(MEDCPT_REVISION).not.toBe("cfc791bc52e286d79a52d4656788fb792e29222b"); // the old 8-bit commit
    expect(MEDCPT_REVISION).toBe("df98c9787f19058d557407b362beff54e608c0b0"); // the commit holding onnx/model_fp16.onnx
  });
});
