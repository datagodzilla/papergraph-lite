// SPEC-025 D1, D4, A2 and ISSUE-022: the page's side of the MedCPT worker. loadMedcptScorer keeps its signature;
// scoring happens in the worker, so the page's timer can give PubMed's order back on time. The worker is a fake.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { ArticleView } from "@/lib/graph";
import { rerankTop } from "@/lib/rank/medcpt";
import { loadMedcptScorer, type MedcptWorker } from "@/lib/rank/medcpt-model";
import type { FromWorker, ToWorker } from "@/lib/rank/medcpt-worker-handler";

class FakeWorker implements MedcptWorker {
  sent: ToWorker[] = [];
  terminated = false;
  private listeners: Record<string, ((e: { data?: FromWorker }) => void)[]> = {};
  postMessage(m: ToWorker) {
    this.sent.push(m);
  }
  addEventListener(type: "message" | "error", fn: (e: { data?: FromWorker }) => void) {
    (this.listeners[type] ??= []).push(fn);
  }
  terminate() {
    this.terminated = true;
  }
  reply(m: FromWorker) {
    for (const fn of this.listeners.message ?? []) fn({ data: m });
  }
  crash() {
    for (const fn of this.listeners.error ?? []) fn({});
  }
}

const tick = () => new Promise((r) => setTimeout(r, 0));

async function ready(worker: FakeWorker, onProgress?: (f: number) => void) {
  const loading = loadMedcptScorer(onProgress, () => worker);
  await tick();
  worker.reply({ type: "ready" });
  return loading;
}

function papers(n: number): ArticleView[] {
  return Array.from({ length: n }, (_, i) => ({
    rank: i,
    record: { pmid: String(3000 + i), title: `Synthetic ${i}`, titleSource: "article", abstract: [] },
  })) as unknown as ArticleView[];
}

describe("loadMedcptScorer talks to the MedCPT worker (SPEC-025 A2)", () => {
  afterEach(() => {
    vi.doUnmock("@/lib/config");
    vi.resetModules();
  });

  it("refuses while the model is unpinned, and starts no worker", async () => {
    vi.resetModules();
    vi.doMock("@/lib/config", async (importOriginal) => ({
      ...(await importOriginal<typeof import("@/lib/config")>()),
      medcptPinned: () => false,
    }));
    const { loadMedcptScorer: load } = await import("@/lib/rank/medcpt-model");
    const make = vi.fn(() => new FakeWorker());
    await expect(load(undefined, make)).rejects.toThrow(/not pinned/);
    expect(make).not.toHaveBeenCalled();
  });

  it("asks the worker to load, passes progress on, and resolves when it is ready", async () => {
    const worker = new FakeWorker();
    const seen: number[] = [];
    const loading = loadMedcptScorer((f) => seen.push(f), () => worker);
    await tick();
    expect(worker.sent).toEqual([{ type: "load" }]);
    worker.reply({ type: "progress", fraction: 0.25 });
    worker.reply({ type: "ready" });
    await expect(loading).resolves.toBeTypeOf("function");
    expect(seen).toEqual([0.25]);
  });

  it("a load error or a crashed worker rejects, and the worker is stopped", async () => {
    const a = new FakeWorker();
    const la = loadMedcptScorer(undefined, () => a);
    await tick();
    a.reply({ type: "error", message: "network down" });
    await expect(la).rejects.toThrow("network down");
    expect(a.terminated).toBe(true);

    const b = new FakeWorker();
    const lb = loadMedcptScorer(undefined, () => b);
    await tick();
    b.crash();
    await expect(lb).rejects.toThrow(/worker/i);
    expect(b.terminated).toBe(true);
  });

  it("matches each score reply to its request by id, and rejects on an error reply", async () => {
    const worker = new FakeWorker();
    const score = await ready(worker);
    const first = score("q1", ["a", "b"]);
    const second = score("q2", ["c"]);
    const [s1, s2] = worker.sent.slice(1) as Extract<ToWorker, { type: "score" }>[];
    expect([s1.query, s1.texts, s2.query, s2.texts]).toEqual(["q1", ["a", "b"], "q2", ["c"]]);
    expect(s1.id).not.toBe(s2.id);
    worker.reply({ type: "scores", id: s2.id, scores: [9] });
    worker.reply({ type: "scores", id: s1.id, scores: [1, 2] });
    await expect(first).resolves.toEqual([1, 2]);
    await expect(second).resolves.toEqual([9]);

    const third = score("q3", ["d"]);
    const s3 = worker.sent[3] as Extract<ToWorker, { type: "score" }>;
    worker.reply({ type: "scores", id: s3.id, error: "session failed" });
    await expect(third).rejects.toThrow("session failed");
  });

  it("a ranking whose scores arrive after the budget gives PubMed's order (regression: ISSUE-022)", async () => {
    const worker = new FakeWorker();
    const score = await ready(worker);
    const late = rerankTop("q", papers(3), score, { timeoutMs: 30 });
    const req = worker.sent[1] as Extract<ToWorker, { type: "score" }>;
    setTimeout(() => worker.reply({ type: "scores", id: req.id, scores: [1, 3, 2] }), 80);
    expect((await late).order).toBe("pubmed-fallback");

    const onTime = rerankTop("q", papers(3), score, { timeoutMs: 200 });
    const req2 = worker.sent[2] as Extract<ToWorker, { type: "score" }>;
    worker.reply({ type: "scores", id: req2.id, scores: [1, 3, 2] });
    const r = await onTime;
    expect(r.order).toBe("medcpt");
    expect(r.articles.map((a) => a.record.pmid)).toEqual(["3001", "3002", "3000"]);
  });

  it("aborting the signal during load rejects and terminates the worker", async () => {
    const worker = new FakeWorker();
    const ctl = new AbortController();
    const loading = loadMedcptScorer(undefined, () => worker, { signal: ctl.signal });
    await tick();
    ctl.abort();
    await expect(loading).rejects.toThrow(/abort/i);
    expect(worker.terminated).toBe(true);
  });

  it("a worker crash after ready calls onCrash, and a later score call rejects at once instead of waiting (M7)", async () => {
    const worker = new FakeWorker();
    const onCrash = vi.fn();
    const loading = loadMedcptScorer(undefined, () => worker, { onCrash });
    await tick();
    worker.reply({ type: "ready" });
    const score = await loading;
    expect(onCrash).not.toHaveBeenCalled();
    worker.crash();
    expect(onCrash).toHaveBeenCalledTimes(1);
    expect(worker.terminated).toBe(true);
    const sentBefore = worker.sent.length;
    await expect(score("q", ["a"])).rejects.toThrow(/worker/i);
    expect(worker.sent.length).toBe(sentBefore);
  });

  it("starts the real worker from a same-origin module URL (no blob:)", () => {
    const src = readFileSync(join(process.cwd(), "lib", "rank", "medcpt-model.ts"), "utf8");
    expect(src).toMatch(/new Worker\(new URL\("\.\/medcpt\.worker\.ts", import\.meta\.url\), \{ type: "module"/);
    expect(src).not.toMatch(/blob:|createObjectURL/);
  });
});
