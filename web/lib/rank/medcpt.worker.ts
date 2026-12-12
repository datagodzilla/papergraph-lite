// SPEC-025 A2: the MedCPT worker. Scoring runs here, off the page's main thread, so the page stays usable and the
// RANK_TIMEOUT_S timer can fire. The page's <meta> content security policy doesn't reach a worker, so fetch is
// replaced by the allowlist guard before transformers.js is loaded. Started by lib/rank/medcpt-model.ts.
import { createMedcptScorer, type TransformersLike } from "@/lib/rank/medcpt-scorer";
import { createWorkerHandler, type FromWorker, type ToWorker } from "@/lib/rank/medcpt-worker-handler";
import { makeGuardedFetch } from "@/lib/rank/worker-fetch";

const scope = globalThis as unknown as {
  location: { origin: string };
  fetch: typeof fetch;
  postMessage(message: FromWorker): void;
  onmessage: ((event: MessageEvent<ToWorker>) => void) | null;
};

const ownFetch = scope.fetch.bind(scope);
// Every fetch in this worker, including the ONNX runtime's own, goes through the guard.
scope.fetch = makeGuardedFetch(ownFetch, scope.location.origin) as typeof fetch;

const handle = createWorkerHandler(
  async (onProgress) => {
    const tf = (await import("@huggingface/transformers")) as unknown as TransformersLike;
    return createMedcptScorer(tf, scope.location.origin, ownFetch, onProgress);
  },
  (message) => scope.postMessage(message),
);

scope.onmessage = (event) => {
  void handle(event.data);
};
