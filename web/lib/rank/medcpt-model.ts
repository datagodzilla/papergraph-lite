// SPEC-025 D1, D2, D5: the browser's MedCPT cross-encoder, loaded only after the visitor turns the switch on.
// transformers.js is imported dynamically here and nowhere else, so it never ships in the first page load.
import { MEDCPT_DTYPE, MEDCPT_MAX_TOKENS, MEDCPT_MODEL_REPO, MEDCPT_REVISION, medcptPinned } from "@/lib/config";
import type { PairScorer } from "@/lib/rank/medcpt";

/** Pairs scored per model call; keeps memory flat on small machines. */
const BATCH = 8;

/**
 * Loads the tokenizer and the model from the pinned Hugging Face repository and commit, and returns a scorer that
 * gives one logit per (question, paper text) pair. Rejects while the repository or commit is unpinned, so the
 * switch falls back to PubMed's order instead of loading an unchecked file.
 */
export async function loadMedcptScorer(onProgress?: (fraction: number) => void): Promise<PairScorer> {
  if (!medcptPinned()) throw new Error("MedCPT model not pinned (SPEC-025 D1)");
  const { AutoModelForSequenceClassification, AutoTokenizer, env } = await import("@huggingface/transformers");
  env.allowLocalModels = false;
  // The ONNX runtime's own files come from this site (copied in by the MedCPT eval build), never from a CDN: the
  // content security policy allows only 'self' and ALLOWED_ORIGINS (SPEC-025 D3, A1).
  const onnx = env.backends.onnx;
  if (onnx.wasm) onnx.wasm.wasmPaths = `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/ort/`;
  const progress = (p: { status?: string; progress?: number }) => {
    if (p.status === "progress" && typeof p.progress === "number") onProgress?.(Math.min(1, p.progress / 100));
  };
  const opts = { revision: MEDCPT_REVISION, progress_callback: progress };
  const tokenizer = await AutoTokenizer.from_pretrained(MEDCPT_MODEL_REPO, opts);
  const model = await AutoModelForSequenceClassification.from_pretrained(MEDCPT_MODEL_REPO, { ...opts, dtype: MEDCPT_DTYPE });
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
      scores.push(...Array.from(logits.data as Float32Array, Number));
    }
    return scores;
  };
}
