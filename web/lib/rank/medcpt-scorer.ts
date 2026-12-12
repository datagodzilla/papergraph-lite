// SPEC-025 D1, D5, A1, A2: the MedCPT cross-encoder, run inside the worker (lib/rank/medcpt.worker.ts). The
// transformers.js module is passed in, so this file never imports it and tests pass a fake.
import { MEDCPT_DTYPE, MEDCPT_MAX_TOKENS, MEDCPT_MODEL_REPO, MEDCPT_REVISION } from "@/lib/config";
import type { PairScorer } from "@/lib/rank/medcpt";
import { makeGuardedFetch } from "@/lib/rank/worker-fetch";

/** Pairs scored per model call; keeps memory flat on small machines. */
const BATCH = 8;

type Progress = { status?: string; progress?: number };
type LoadOpts = { revision: string; progress_callback: (p: Progress) => void; dtype?: string };

/** The parts of transformers.js the scorer uses. */
export interface TransformersLike {
  env: {
    allowLocalModels: boolean;
    fetch: unknown;
    backends: { onnx: { wasm?: { wasmPaths?: unknown } } };
  };
  AutoTokenizer: {
    from_pretrained(
      repo: string,
      opts: LoadOpts,
    ): Promise<(queries: string[], opts: { text_pair: string[]; padding: boolean; truncation: boolean; max_length: number }) => unknown>;
  };
  AutoModelForSequenceClassification: {
    from_pretrained(repo: string, opts: LoadOpts): Promise<(inputs: unknown) => Promise<{ logits: { data: ArrayLike<number> } }>>;
  };
}

/**
 * Loads the tokenizer and the model from the pinned repository and commit, and returns a scorer that gives one
 * logit per (question, paper text) pair.
 *
 * Args:
 *   tf: The transformers.js module.
 *   siteOrigin: The site's origin, for the fetch guard.
 *   baseFetch: The worker's own fetch, wrapped by the guard.
 *   onProgress: Load progress, 0 to 1.
 *   basePath: The site's base path; the ONNX runtime files are served from `${basePath}/ort/` (A1).
 */
export async function createMedcptScorer(
  tf: TransformersLike,
  siteOrigin: string,
  baseFetch: typeof fetch,
  onProgress?: (fraction: number) => void,
  basePath: string = process.env.NEXT_PUBLIC_BASE_PATH ?? "",
): Promise<PairScorer> {
  const { env } = tf;
  env.allowLocalModels = false;
  env.fetch = makeGuardedFetch(baseFetch, siteOrigin);
  if (env.backends.onnx.wasm) env.backends.onnx.wasm.wasmPaths = `${basePath}/ort/`;
  const progress = (p: Progress) => {
    if (p.status === "progress" && typeof p.progress === "number") onProgress?.(Math.min(1, p.progress / 100));
  };
  const opts = { revision: MEDCPT_REVISION, progress_callback: progress };
  const tokenizer = await tf.AutoTokenizer.from_pretrained(MEDCPT_MODEL_REPO, opts);
  const model = await tf.AutoModelForSequenceClassification.from_pretrained(MEDCPT_MODEL_REPO, { ...opts, dtype: MEDCPT_DTYPE });
  onProgress?.(1);
  return async (query, texts) => {
    const scores: number[] = [];
    for (let i = 0; i < texts.length; i += BATCH) {
      const batch = texts.slice(i, i + BATCH);
      const inputs = tokenizer(
        batch.map(() => query),
        { text_pair: batch, padding: true, truncation: true, max_length: MEDCPT_MAX_TOKENS },
      );
      const { logits } = await model(inputs);
      scores.push(...Array.from(logits.data, Number));
    }
    return scores;
  };
}
