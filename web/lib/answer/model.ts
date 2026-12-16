import type { MLCEngineInterface } from "@mlc-ai/web-llm"; // type only: no runtime import
import { DRAFT_SCHEMA } from "@/lib/answer/prompt";
import type { ChatMessage } from "@/lib/answer/types";

export type ModelErrorCode = "no_webgpu" | "out_of_memory" | "load_failed";

/**
 * A model problem the screen can explain in plain words. The code is a fixed word; the message is never shown.
 * `detail` keeps the original error's name and message for logs and eval runs (ISSUE-030); the page never shows it.
 */
export class ModelError extends Error {
  readonly code: ModelErrorCode;
  readonly detail?: string;
  constructor(code: ModelErrorCode, message?: string, detail?: string) {
    super(message ?? code);
    this.name = "ModelError";
    this.code = code;
    if (detail !== undefined) this.detail = detail;
  }
}

const DETAIL_MAX = 500;

/** "Name: message" for an Error, the string itself otherwise, cut to 500 characters. */
export function errorDetail(err: unknown): string {
  const text = err instanceof Error ? `${err.name}: ${err.message}` : String(err);
  return text.slice(0, DETAIL_MAX);
}

/** The small interface the graph uses, so tests use a fake and only the browser loads WebLLM. */
export interface AnswerModel {
  load(onProgress: (fraction: number) => void, signal?: AbortSignal): Promise<void>;
  /** `schema` is the JSON schema WebLLM's JSON mode must follow; omitted means DRAFT_SCHEMA, so the answer path is unchanged (SPEC-031 D2). */
  generate(
    messages: ChatMessage[],
    opts: {
      maxTokens: number;
      signal?: AbortSignal;
      schema?: string;
      /**
       * Called once, at the moment the call actually begins on the engine (after any wait in a queue, and not at all
       * for a call that was already aborted). Lets a caller start its timeout from there (SPEC-031 D9).
       */
      onStart?: () => void;
    },
  ): Promise<string>;
}

export interface FakeModelOptions {
  /** generate() never resolves; it rejects with AbortError once its signal aborts. For timeout tests. */
  hang?: boolean;
  /** load() rejects with this error. */
  loadError?: Error;
  /** generate() rejects with this error. */
  generateError?: Error;
}

/** A model that returns its replies in order and throws once they run out. For tests. */
export function createFakeModel(replies: string[], opts: FakeModelOptions = {}): AnswerModel {
  let next = 0;
  return {
    async load(onProgress, signal) {
      if (signal?.aborted) throw abortError();
      if (opts.loadError) throw opts.loadError;
      onProgress(1);
    },
    generate(_messages, { signal, onStart }) {
      return new Promise<string>((resolve, reject) => {
        if (signal?.aborted) return reject(abortError());
        onStart?.();
        if (opts.hang) {
          signal?.addEventListener("abort", () => reject(abortError()), { once: true });
          return;
        }
        if (opts.generateError) return reject(opts.generateError);
        if (next >= replies.length) return reject(new Error("fake model: no replies left"));
        resolve(replies[next++]);
      });
    },
  };
}

/** True when this browser exposes WebGPU. */
export function hasWebGpu(): boolean {
  return typeof navigator !== "undefined" && "gpu" in navigator && Boolean((navigator as { gpu?: unknown }).gpu);
}

function abortError(): Error {
  return new DOMException("Aborted", "AbortError");
}

/** WebLLM sets a stable `name` on its error classes; only IntegrityError is exported, so match by name. */
const NAME_TO_CODE: Record<string, ModelErrorCode> = {
  WebGPUNotAvailableError: "no_webgpu",
  WebGPUNotFoundError: "no_webgpu",
  ShaderF16SupportError: "no_webgpu",
  FeatureSupportError: "no_webgpu",
  DeviceLostError: "out_of_memory",
};

/** Fallback for errors with no known name: only wording that clearly means memory ran out. */
const OUT_OF_MEMORY_TEXT = /out of memory|\boom\b|failed to allocate/i;

function codeFor(err: unknown): ModelErrorCode {
  if (err instanceof ModelError) return err.code;
  if (err instanceof Error) {
    const named = NAME_TO_CODE[err.name];
    if (named) return named;
    if (OUT_OF_MEMORY_TEXT.test(err.message)) return "out_of_memory";
  }
  return "load_failed";
}

/** The fixed code for any error from load() or generate(): by WebLLM's error name, then memory wording. */
export function modelErrorCode(err: unknown): ModelErrorCode {
  return codeFor(err);
}

/**
 * The browser model. `@mlc-ai/web-llm` is reached only through the dynamic import inside load(), so nothing
 * downloads or runs until the visitor has clicked.
 */
export function createWebLlmModel(modelId: string): AnswerModel {
  let engine: MLCEngineInterface | null = null;
  /** The load in flight, shared by every caller. `active` counts callers that have not aborted. */
  let pending: { promise: Promise<void>; active: number; progress: Set<(fraction: number) => void> } | null = null;
  return {
    async load(onProgress, signal) {
      if (engine) return;
      if (!hasWebGpu()) throw new ModelError("no_webgpu");
      if (signal?.aborted) throw abortError();
      if (!pending) {
        const entry = {
          active: 0,
          progress: new Set<(fraction: number) => void>(),
          promise: undefined as unknown as Promise<void>,
        };
        entry.promise = (async () => {
          try {
            const { CreateMLCEngine } = await import("@mlc-ai/web-llm");
            const created = await CreateMLCEngine(modelId, {
              initProgressCallback: (p) => entry.progress.forEach((f) => f(p.progress)),
            });
            if (entry.active === 0) {
              // CreateMLCEngine takes no signal, so the download finished anyway and nobody wants it: free it.
              await created.unload().catch(() => {});
              throw abortError();
            }
            engine = created;
          } catch (err) {
            if (err instanceof DOMException && err.name === "AbortError") throw err;
            throw new ModelError(codeFor(err), undefined, errorDetail(err));
          } finally {
            if (pending === entry) pending = null;
          }
        })();
        pending = entry;
      }
      // A second caller joins the load in flight instead of starting another engine.
      const entry = pending;
      entry.active += 1;
      entry.progress.add(onProgress);
      let left = false;
      const leave = () => {
        if (!left) {
          left = true;
          entry.active -= 1;
          entry.progress.delete(onProgress); // a caller that cancelled hears no more progress
        }
      };
      signal?.addEventListener("abort", leave, { once: true });
      try {
        await entry.promise;
      } finally {
        signal?.removeEventListener("abort", leave);
      }
      if (signal?.aborted) throw abortError(); // this caller cancelled; the engine stays for the others
    },
    async generate(messages, opts) {
      if (!engine) throw new ModelError("load_failed", "model not loaded");
      const { signal } = opts;
      if (signal?.aborted) throw abortError();
      opts.onStart?.();
      const stop = () => engine?.interruptGenerate();
      signal?.addEventListener("abort", stop, { once: true });
      try {
        const reply = await engine.chat.completions.create({
          messages,
          max_tokens: opts.maxTokens,
          temperature: 0,
          stream: false,
          // ISSUE-019: JSON mode with the Draft schema, so the reply is always the shape parseDraft reads.
          response_format: { type: "json_object", schema: opts.schema ?? DRAFT_SCHEMA },
        });
        if (signal?.aborted) throw abortError();
        return reply.choices[0]?.message?.content ?? "";
      } finally {
        signal?.removeEventListener("abort", stop);
      }
    },
  };
}
