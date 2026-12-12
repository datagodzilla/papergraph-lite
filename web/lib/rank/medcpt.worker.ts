// SPEC-025 A2: the MedCPT worker. Scoring runs here, off the page's main thread, so the page stays usable and the
// RANK_TIMEOUT_S timer can fire. The page's <meta> content security policy doesn't reach a worker, so `fetch` and
// `importScripts` are replaced by the allowlist guards before transformers.js is loaded. A redirect is checked on its
// final address only; the live check covers the hosts in between (SPEC-027 D4 M4/M5). Started by lib/rank/medcpt-model.ts.
import { createMedcptScorer, type TransformersLike } from "@/lib/rank/medcpt-scorer";
import { createWorkerHandler, type FromWorker, type ToWorker } from "@/lib/rank/medcpt-worker-handler";
import { guardImportScripts, makeGuardedFetch } from "@/lib/rank/worker-fetch";

const scope = globalThis as unknown as {
  location: { origin: string };
  fetch: typeof fetch;
  importScripts?: (...urls: string[]) => void;
  postMessage(message: FromWorker): void;
  onmessage: ((event: MessageEvent<ToWorker>) => void) | null;
};

const ownFetch = scope.fetch.bind(scope);
// Both guards are installed here. fetch calls (the ONNX runtime's own included) and importScripts calls from this
// scope are checked against the allowlist; a redirected fetch is checked on its final address.
guardImportScripts(scope, scope.location.origin);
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
