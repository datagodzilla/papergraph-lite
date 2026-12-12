// SPEC-025 D1, D2, A2: the page's side of the MedCPT cross-encoder. The model runs in a Web Worker
// (lib/rank/medcpt.worker.ts), started only after the visitor turns the switch on, so the page stays usable while it
// scores and the RANK_TIMEOUT_S timer in rerankTop can fire (ISSUE-022). The page never loads the model library.
import { medcptPinned } from "@/lib/config";
import type { PairScorer } from "@/lib/rank/medcpt";
import type { FromWorker, ToWorker } from "@/lib/rank/medcpt-worker-handler";

/** The parts of a Worker the page uses; tests pass a fake. */
export interface MedcptWorker {
  postMessage(message: ToWorker): void;
  addEventListener(type: "message" | "error", listener: (event: { data?: FromWorker }) => void): void;
  terminate(): void;
}

function startWorker(): MedcptWorker {
  // A same-origin module script, which `script-src 'self'` allows; never an object URL (SPEC-025 A2).
  return new Worker(new URL("./medcpt.worker.ts", import.meta.url), { type: "module", name: "medcpt" }) as unknown as MedcptWorker;
}

/**
 * Starts the MedCPT worker, loads the model from the pinned repository and commit, and returns a scorer that gives
 * one logit per (question, paper text) pair. Rejects while the repository or commit is unpinned (no worker is
 * started), or if the worker fails to load, so the switch falls back to PubMed's order.
 *
 * Args:
 *   onProgress: Model load progress, 0 to 1.
 *   makeWorker: Starts the worker; tests pass a fake.
 *   control: `signal` aborts the load (the worker ends and the load rejects). `onCrash` is called once if the worker
 *     fails after it was ready; scoring then rejects at once (SPEC-027 D3, M7).
 */
export async function loadMedcptScorer(
  onProgress?: (fraction: number) => void,
  makeWorker: () => MedcptWorker = startWorker,
  control: { signal?: AbortSignal; onCrash?: () => void } = {},
): Promise<PairScorer> {
  if (!medcptPinned()) throw new Error("MedCPT model not pinned (SPEC-025 D1)");
  const worker = makeWorker();
  const pending = new Map<number, { resolve: (s: number[]) => void; reject: (e: Error) => void }>();
  let nextId = 1;
  let settleLoad: { resolve: () => void; reject: (e: Error) => void } | null = null;
  let dead: Error | null = null;
  let isReady = false;

  const fail = (error: Error) => {
    if (dead) return;
    dead = error;
    const wasReady = isReady;
    settleLoad?.reject(error);
    settleLoad = null;
    for (const p of pending.values()) p.reject(error);
    pending.clear();
    worker.terminate();
    if (wasReady) control.onCrash?.();
  };

  worker.addEventListener("message", ({ data }) => {
    if (!data) return;
    if (data.type === "progress") onProgress?.(data.fraction);
    else if (data.type === "ready") {
      isReady = true;
      settleLoad?.resolve();
      settleLoad = null;
    } else if (data.type === "error") fail(new Error(data.message));
    else if (data.type === "scores") {
      const p = pending.get(data.id);
      if (!p) return; // a reply for a request nobody waits on
      pending.delete(data.id);
      if ("error" in data) p.reject(new Error(data.error));
      else p.resolve(data.scores);
    }
  });
  worker.addEventListener("error", () => fail(new Error("MedCPT worker failed")));

  const onAbort = () => fail(new Error("MedCPT load aborted"));
  if (control.signal?.aborted) onAbort();
  else control.signal?.addEventListener("abort", onAbort, { once: true });

  try {
    await new Promise<void>((resolve, reject) => {
      settleLoad = { resolve, reject };
      if (dead) return reject(dead);
      worker.postMessage({ type: "load" });
    });
  } finally {
    control.signal?.removeEventListener("abort", onAbort);
  }

  return (query, texts) =>
    new Promise<number[]>((resolve, reject) => {
      if (dead) return reject(dead);
      const id = nextId++;
      pending.set(id, { resolve, reject });
      worker.postMessage({ type: "score", id, query, texts });
    });
}
