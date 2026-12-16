import * as React from "react";

import { createWebLlmModel, type AnswerModel } from "@/lib/answer/model";
import { ANSWER_MODEL_ID } from "@/lib/config";

function abortError(): Error {
  return new DOMException("Aborted", "AbortError");
}

/**
 * SPEC-031 D10: `model` with its generate() calls queued, one at a time, in the order they were made. The page's
 * one engine cannot serve two requests at once, and the answer and the metric labels both use it. A queued call whose
 * signal aborts rejects at once with AbortError and never runs; a call that fails does not block the next. load() is
 * passed through unchanged, so it stays shared as before.
 */
export function serializeGenerate(model: AnswerModel): AnswerModel {
  let tail: Promise<void> = Promise.resolve();
  return {
    load: (onProgress, signal) => model.load(onProgress, signal),
    generate(messages, opts) {
      const { signal } = opts;
      if (signal?.aborted) return Promise.reject(abortError());
      const previous = tail;
      let finished!: () => void;
      tail = new Promise<void>((resolve) => (finished = resolve));
      return new Promise<string>((resolve, reject) => {
        let started = false;
        const onAbort = () => {
          if (!started) reject(abortError()); // the slot is released when its turn comes and finds the abort
        };
        signal?.addEventListener("abort", onAbort, { once: true });
        void previous.then(() => {
          signal?.removeEventListener("abort", onAbort);
          if (signal?.aborted) return finished();
          started = true;
          model.generate(messages, opts).then(resolve, reject).finally(finished);
        });
      });
    },
  };
}

// ready: true once a load() through the shared model has resolved. Read with useModelReady().
let ready = false;
const listeners = new Set<() => void>();
function setReady(): void {
  if (ready) return;
  ready = true;
  listeners.forEach((l) => l());
}

let shared: AnswerModel | null = null;

/** A model whose implementation is imported on its first load() or generate(), so the import stays its own chunk. */
function lazyModel(get: () => Promise<AnswerModel>): AnswerModel {
  let model: Promise<AnswerModel> | null = null;
  const resolved = () => (model ??= get());
  return {
    load: async (onProgress, signal) => (await resolved()).load(onProgress, signal),
    generate: async (messages, opts) => (await resolved()).generate(messages, opts),
  };
}

/**
 * The scripted model for tests (NEXT_PUBLIC_TEST_FAKE_MODEL=1), else WebLLM. SPEC-034 D4: the flag is read literally and
 * next.config.ts always defines it, so a public build folds the test to false and drops the import and the test model.
 */
function baseModel(): AnswerModel {
  if (process.env.NEXT_PUBLIC_TEST_FAKE_MODEL === "1") {
    return lazyModel(() => import("@/components/answer/test-model").then((m) => m.createScriptedModel()));
  }
  return createWebLlmModel(ANSWER_MODEL_ID);
}

/**
 * The page's one model. The answer panel and the metric labels share it, so the ~1.8 GB engine is loaded onto the GPU
 * once and the shared-load logic in createWebLlmModel applies. Creating it downloads nothing; only load() does (R12).
 * generate() calls run one at a time (serializeGenerate). The scripted model stands in for tests (NEXT_PUBLIC_TEST_FAKE_MODEL=1).
 */
export function sharedModel(): AnswerModel {
  if (shared) return shared;
  const inner = serializeGenerate(baseModel());
  shared = {
    generate: inner.generate,
    async load(onProgress, signal) {
      await inner.load(onProgress, signal);
      setReady();
    },
  };
  return shared;
}

/** True once a load() through sharedModel() has resolved, which is the visitor's opt-in to the model (SPEC-031 D10). */
export function useModelReady(): boolean {
  return React.useSyncExternalStore(
    (onChange) => {
      listeners.add(onChange);
      return () => listeners.delete(onChange);
    },
    () => ready,
    () => false,
  );
}

/**
 * Browser tests only (NEXT_PUBLIC_TEST_FAKE_MODEL=1): the metrics-on build does not show the answer button, so the
 * test loads the scripted model through this hook, as a visitor's click would. A deployed build has no such hook: the
 * flag is read literally, so the block folds away (SPEC-034 D4), and scripts/check-no-test-hooks.mjs checks out/ for it.
 */
if (typeof window !== "undefined" && process.env.NEXT_PUBLIC_TEST_FAKE_MODEL === "1") {
  (window as unknown as { __loadSharedModel?: () => Promise<void> }).__loadSharedModel = () => sharedModel().load(() => {});
}
