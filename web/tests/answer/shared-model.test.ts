// @vitest-environment jsdom
// SPEC-031 D4, D10 (Task 5, T5-R2): the page's one model, shared by the answer panel and the metric labels, with its
// generate() calls queued one at a time. Synthetic text only; no model is downloaded (the scripted model is used).
import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { AnswerModel } from "@/lib/answer/model";
import { serializeGenerate, sharedModel, useModelReady } from "@/lib/answer/shared-model";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

afterEach(() => {
  vi.unstubAllEnvs();
});

const msgs = [{ role: "user" as const, content: "hi" }];

/** A model whose generate() calls stay open until the test settles them, and which counts how many run at once. */
function controlled() {
  const open: { resolve: (s: string) => void; reject: (e: Error) => void }[] = [];
  const log = { started: 0, running: 0, maxRunning: 0 };
  const model: AnswerModel = {
    async load(onProgress) {
      onProgress(1);
    },
    generate(_m, opts) {
      opts.onStart?.();
      log.started += 1;
      log.running += 1;
      log.maxRunning = Math.max(log.maxRunning, log.running);
      return new Promise<string>((resolve, reject) => {
        open.push({
          resolve: (s) => {
            log.running -= 1;
            resolve(s);
          },
          reject: (e) => {
            log.running -= 1;
            reject(e);
          },
        });
      });
    },
  };
  return { model, open, log };
}

const tick = () => new Promise((r) => setTimeout(r, 0));

describe("serializeGenerate", () => {
  it("two generate calls never overlap, and run in the order they were made", async () => {
    const { model, open, log } = controlled();
    const queued = serializeGenerate(model);
    const first = queued.generate(msgs, { maxTokens: 5 });
    const second = queued.generate(msgs, { maxTokens: 5 });
    await tick();
    expect(log.started).toBe(1); // the second waits for the first
    open[0]!.resolve("one");
    expect(await first).toBe("one");
    await tick();
    expect(log.started).toBe(2);
    open[1]!.resolve("two");
    expect(await second).toBe("two");
    expect(log.maxRunning).toBe(1);
  });

  it("a queued call aborted before its turn rejects at once with AbortError and never reaches the model", async () => {
    const { model, open, log } = controlled();
    const queued = serializeGenerate(model);
    const first = queued.generate(msgs, { maxTokens: 5 });
    const ctl = new AbortController();
    const second = queued.generate(msgs, { maxTokens: 5, signal: ctl.signal });
    const third = queued.generate(msgs, { maxTokens: 5 });
    await tick();
    ctl.abort();
    await expect(second).rejects.toMatchObject({ name: "AbortError" }); // before the first has settled
    open[0]!.resolve("one");
    await first;
    await tick();
    expect(log.started).toBe(2); // first, then third; the aborted one was skipped
    open[1]!.resolve("three");
    expect(await third).toBe("three");
  });

  it("calls the queued call's onStart only when it starts; an aborted queued call never does", async () => {
    const { model, open } = controlled();
    const queued = serializeGenerate(model);
    const starts: string[] = [];
    const first = queued.generate(msgs, { maxTokens: 5, onStart: () => starts.push("first") });
    const ctl = new AbortController();
    const gone = queued.generate(msgs, { maxTokens: 5, signal: ctl.signal, onStart: () => starts.push("gone") });
    const second = queued.generate(msgs, { maxTokens: 5, onStart: () => starts.push("second") });
    await tick();
    expect(starts).toEqual(["first"]); // the others are still queued
    ctl.abort();
    await expect(gone).rejects.toMatchObject({ name: "AbortError" });
    open[0]!.resolve("one");
    await first;
    await tick();
    expect(starts).toEqual(["first", "second"]);
    open[1]!.resolve("two");
    await second;
    expect(starts).not.toContain("gone");
  });

  it("a call whose signal is already aborted rejects without waiting", async () => {
    const { model, log } = controlled();
    const queued = serializeGenerate(model);
    const ctl = new AbortController();
    ctl.abort();
    await expect(queued.generate(msgs, { maxTokens: 5, signal: ctl.signal })).rejects.toMatchObject({ name: "AbortError" });
    expect(log.started).toBe(0);
  });

  it("a failed call does not block the next one", async () => {
    const { model, open } = controlled();
    const queued = serializeGenerate(model);
    const first = queued.generate(msgs, { maxTokens: 5 });
    const second = queued.generate(msgs, { maxTokens: 5 });
    await tick();
    open[0]!.reject(new Error("boom"));
    await expect(first).rejects.toThrow("boom");
    await tick();
    open[1]!.resolve("ok");
    expect(await second).toBe("ok");
  });
});

describe("sharedModel", () => {
  it("the answer panel and the cards get the same instance; ready turns true after load", async () => {
    vi.stubEnv("NEXT_PUBLIC_TEST_FAKE_MODEL", "1");
    expect(sharedModel()).toBe(sharedModel());
    const seen: boolean[] = [];
    function Probe() {
      seen.push(useModelReady());
      return null;
    }
    const host = document.createElement("div");
    const root = createRoot(host);
    await act(async () => root.render(createElement(Probe)));
    expect(seen.at(-1)).toBe(false);
    await act(async () => {
      await sharedModel().load(() => {});
    });
    expect(seen.at(-1)).toBe(true);
    await act(async () => root.unmount());
  });

  it("two generate calls through sharedModel() never overlap", async () => {
    vi.stubEnv("NEXT_PUBLIC_TEST_FAKE_MODEL", "1");
    vi.useFakeTimers();
    try {
      const m = sharedModel();
      const settled: number[] = [];
      // The scripted model "writes" for 1500 ms per call, so overlapping calls would both settle at 1500 ms.
      const a = m.generate(msgs, { maxTokens: 5 }).then(() => settled.push(1));
      const b = m.generate(msgs, { maxTokens: 5 }).then(() => settled.push(2));
      await vi.advanceTimersByTimeAsync(1600);
      expect(settled).toEqual([1]);
      await vi.advanceTimersByTimeAsync(1600);
      expect(settled).toEqual([1, 2]);
      await Promise.all([a, b]);
    } finally {
      vi.useRealTimers();
    }
  });
});
