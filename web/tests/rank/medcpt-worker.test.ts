// SPEC-025 A2: the MedCPT worker's message handling. The page sends load and score; the worker answers with
// progress, ready, error and scores (matched by id). The scorer here is a fake.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";

import type { PairScorer } from "@/lib/rank/medcpt";
import { createWorkerHandler, type FromWorker } from "@/lib/rank/medcpt-worker-handler";

function setup(load: (onProgress: (f: number) => void) => Promise<PairScorer>) {
  const posted: FromWorker[] = [];
  return { posted, handle: createWorkerHandler(load, (m) => posted.push(m)) };
}

describe("the MedCPT worker's messages (SPEC-025 A2)", () => {
  it("load reports progress, then ready; a second load doesn't load the model again", async () => {
    const load = vi.fn(async (onProgress: (f: number) => void) => {
      onProgress(0.5);
      onProgress(1);
      return (async (_q: string, texts: string[]) => texts.map(() => 0)) as PairScorer;
    });
    const { posted, handle } = setup(load);
    await handle({ type: "load" });
    await handle({ type: "load" });
    expect(load).toHaveBeenCalledTimes(1);
    expect(posted).toEqual([{ type: "progress", fraction: 0.5 }, { type: "progress", fraction: 1 }, { type: "ready" }, { type: "ready" }]);
  });

  it("a failed load answers with an error message", async () => {
    const { posted, handle } = setup(async () => {
      throw new Error("network down");
    });
    await handle({ type: "load" });
    expect(posted).toEqual([{ type: "error", message: "network down" }]);
  });

  it("score answers with the scores under the request's id, one request at a time", async () => {
    const order: string[] = [];
    const scorer: PairScorer = async (q, texts) => {
      order.push(`start ${q}`);
      await new Promise((r) => setTimeout(r, 5));
      order.push(`end ${q}`);
      return texts.map((_, i) => i + q.length);
    };
    const { posted, handle } = setup(async () => scorer);
    await handle({ type: "load" });
    await Promise.all([
      handle({ type: "score", id: 1, query: "ab", texts: ["x", "y"] }),
      handle({ type: "score", id: 2, query: "abc", texts: ["x"] }),
    ]);
    expect(order).toEqual(["start ab", "end ab", "start abc", "end abc"]);
    expect(posted.slice(1)).toEqual([
      { type: "scores", id: 1, scores: [2, 3] },
      { type: "scores", id: 2, scores: [3] },
    ]);
  });

  it("score before load, or a scorer failure, answers with an error under the id", async () => {
    const { posted, handle } = setup(async () => async () => {
      throw new Error("session failed");
    });
    await handle({ type: "score", id: 7, query: "q", texts: ["x"] });
    await handle({ type: "load" });
    await handle({ type: "score", id: 8, query: "q", texts: ["x"] });
    expect(posted).toEqual([
      { type: "scores", id: 7, error: "model not loaded" },
      { type: "ready" },
      { type: "scores", id: 8, error: "session failed" },
    ]);
  });
});

describe("the worker entry (lib/rank/medcpt.worker.ts)", () => {
  const src = readFileSync(join(process.cwd(), "lib", "rank", "medcpt.worker.ts"), "utf8");

  it("guards fetch before transformers.js is imported, and imports it only dynamically", () => {
    const guard = src.indexOf("makeGuardedFetch(");
    const imp = src.search(/import\(\s*"@huggingface\/transformers"\s*\)/);
    expect(guard).toBeGreaterThan(-1);
    expect(imp).toBeGreaterThan(guard);
    expect(src).not.toMatch(/^\s*import\s[^(]*from\s+"@huggingface\/transformers"/m);
  });

  it("answers messages through the tested handler", () => {
    expect(src).toContain("createWorkerHandler(");
    expect(src).toMatch(/onmessage|addEventListener\("message"/);
  });
});
