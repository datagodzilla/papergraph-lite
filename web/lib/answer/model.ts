import type { MLCEngineInterface } from "@mlc-ai/web-llm"; // type only: no runtime import
import type { ChatMessage } from "@/lib/answer/types";

export type ModelErrorCode = "no_webgpu" | "out_of_memory" | "load_failed";

/** A model problem the screen can explain in plain words. The code is a fixed word; the message is never shown. */
export class ModelError extends Error {
  readonly code: ModelErrorCode;
  constructor(code: ModelErrorCode, message?: string) {
    super(message ?? code);
    this.name = "ModelError";
    this.code = code;
  }
}

/** The small interface the graph uses, so tests use a fake and only the browser loads WebLLM. */
export interface AnswerModel {
  load(onProgress: (fraction: number) => void, signal?: AbortSignal): Promise<void>;
  generate(messages: ChatMessage[], opts: { maxTokens: number; signal?: AbortSignal }): Promise<string>;
}

/** A model that returns its replies in order and throws once they run out. For tests. */
export function createFakeModel(replies: string[]): AnswerModel {
  let next = 0;
  return {
    async load(onProgress) {
      onProgress(1);
    },
    async generate() {
      if (next >= replies.length) throw new Error("fake model: no replies left");
      return replies[next++];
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
  if (err instanceof Error) {
    const named = NAME_TO_CODE[err.name];
    if (named) return named;
    if (OUT_OF_MEMORY_TEXT.test(err.message)) return "out_of_memory";
  }
  return "load_failed";
}

/**
 * The browser model. `@mlc-ai/web-llm` is reached only through the dynamic import inside load(), so nothing
 * downloads or runs until the visitor has clicked.
 */
export function createWebLlmModel(modelId: string): AnswerModel {
  let engine: MLCEngineInterface | null = null;
  return {
    async load(onProgress, signal) {
      if (engine) return;
      if (!hasWebGpu()) throw new ModelError("no_webgpu");
      if (signal?.aborted) throw abortError();
      try {
        const { CreateMLCEngine } = await import("@mlc-ai/web-llm");
        const created = await CreateMLCEngine(modelId, {
          initProgressCallback: (p) => onProgress(p.progress),
        });
        if (signal?.aborted) {
          // CreateMLCEngine takes no signal, so the download finished anyway: free it.
          await created.unload().catch(() => {});
          throw abortError();
        }
        engine = created;
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") throw err;
        throw new ModelError(codeFor(err));
      }
    },
    async generate(messages, opts) {
      if (!engine) throw new ModelError("load_failed", "model not loaded");
      const { signal } = opts;
      if (signal?.aborted) throw abortError();
      const stop = () => engine?.interruptGenerate();
      signal?.addEventListener("abort", stop, { once: true });
      try {
        const reply = await engine.chat.completions.create({
          messages,
          max_tokens: opts.maxTokens,
          temperature: 0,
          stream: false,
        });
        if (signal?.aborted) throw abortError();
        return reply.choices[0]?.message?.content ?? "";
      } finally {
        signal?.removeEventListener("abort", stop);
      }
    },
  };
}
