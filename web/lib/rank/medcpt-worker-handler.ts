// SPEC-025 A2: the messages between the page and the MedCPT worker, and the worker's side of them.
import type { PairScorer } from "@/lib/rank/medcpt";

/** What the page sends. */
export type ToWorker = { type: "load" } | { type: "score"; id: number; query: string; texts: string[] };

/** What the worker answers. A `scores` reply carries either the scores or an error, under the request's id. */
export type FromWorker =
  | { type: "progress"; fraction: number }
  | { type: "ready" }
  | { type: "error"; message: string }
  | { type: "scores"; id: number; scores: number[] }
  | { type: "scores"; id: number; error: string };

const messageOf = (e: unknown) => (e instanceof Error ? e.message : String(e));

/**
 * Returns the worker's message handler. The model loads once; score requests run one at a time, in arrival order,
 * so two rankings never share the ONNX session.
 *
 * Args:
 *   load: Loads the scorer, reporting progress from 0 to 1.
 *   post: Sends a message back to the page.
 */
export function createWorkerHandler(
  load: (onProgress: (fraction: number) => void) => Promise<PairScorer>,
  post: (message: FromWorker) => void,
): (message: ToWorker) => Promise<void> {
  let loading: Promise<PairScorer> | null = null;
  let queue: Promise<unknown> = Promise.resolve();

  return async (message) => {
    if (message.type === "load") {
      loading ??= load((fraction) => post({ type: "progress", fraction }));
      try {
        await loading;
        post({ type: "ready" });
      } catch (e) {
        loading = null; // a later load may try again
        post({ type: "error", message: messageOf(e) });
      }
      return;
    }
    const { id, query, texts } = message;
    const run = queue.then(async () => {
      if (!loading) return post({ type: "scores", id, error: "model not loaded" });
      try {
        const scorer = await loading;
        post({ type: "scores", id, scores: await scorer(query, texts) });
      } catch (e) {
        post({ type: "scores", id, error: messageOf(e) });
      }
    });
    queue = run;
    await run;
  };
}
