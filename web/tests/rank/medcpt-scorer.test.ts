// SPEC-025 D1, D5, A1, A2: the scorer that runs inside the MedCPT worker. transformers.js is passed in, so a fake
// stands in for it here and nothing downloads.
import { describe, expect, it } from "vitest";

import { OriginNotAllowedError } from "@/lib/net";
import { createMedcptScorer, type TransformersLike } from "@/lib/rank/medcpt-scorer";

const SITE = "https://datagodzilla.github.io";

function fakeTransformers() {
  const calls: { kind: string; repo: string; opts: Record<string, unknown> }[] = [];
  const tokenized: { queries: string[]; pairs: string[]; opts: Record<string, unknown> }[] = [];
  const tf = {
    env: { allowLocalModels: true, fetch: undefined as unknown, backends: { onnx: { wasm: {} as { wasmPaths?: string } } } },
    AutoTokenizer: {
      from_pretrained: async (repo: string, opts: Record<string, unknown>) => {
        calls.push({ kind: "tokenizer", repo, opts });
        return (queries: string[], o: { text_pair: string[] } & Record<string, unknown>) => {
          tokenized.push({ queries, pairs: o.text_pair, opts: o });
          return { n: queries.length };
        };
      },
    },
    AutoModelForSequenceClassification: {
      from_pretrained: async (repo: string, opts: Record<string, unknown>) => {
        calls.push({ kind: "model", repo, opts });
        let base = 0;
        return async (inputs: { n: number }) => ({ logits: { data: Float32Array.from({ length: inputs.n }, () => (base += 1)) } });
      },
    },
  };
  return { tf: tf as unknown as TransformersLike, raw: tf, calls, tokenized };
}

describe("the MedCPT scorer inside the worker (SPEC-025 D1, D5, A2)", () => {
  it("loads the pinned repository at the pinned commit, 8-bit", async () => {
    const { tf, calls } = fakeTransformers();
    await createMedcptScorer(tf, SITE, fetch);
    expect(calls.map((c) => [c.kind, c.repo, c.opts.revision])).toEqual([
      ["tokenizer", "datagodzilla/MedCPT-Cross-Encoder-ONNX", "cfc791bc52e286d79a52d4656788fb792e29222b"],
      ["model", "datagodzilla/MedCPT-Cross-Encoder-ONNX", "cfc791bc52e286d79a52d4656788fb792e29222b"],
    ]);
    expect(calls[1].opts.dtype).toBe("q8");
  });

  it("scores one logit per pair, in order, in batches of at most 8, truncated at 512 tokens", async () => {
    const { tf, tokenized } = fakeTransformers();
    const score = await createMedcptScorer(tf, SITE, fetch);
    const texts = Array.from({ length: 11 }, (_, i) => `synthetic passage ${i}`);
    // The fake numbers its outputs across calls, so 1..11 also proves the batches come back in order.
    expect(await score("synthetic question", texts)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
    expect(tokenized.map((t) => t.pairs.length)).toEqual([8, 3]);
    expect(tokenized[0].queries.every((q) => q === "synthetic question")).toBe(true);
    expect(tokenized[0].opts).toMatchObject({ padding: true, truncation: true, max_length: 512 });
  });

  it("installs the allowlist fetch guard, serves the runtime from the site and never reads local models", async () => {
    const { tf, raw } = fakeTransformers();
    await createMedcptScorer(tf, SITE, fetch, undefined, "/papergraph-lite");
    expect(raw.env.allowLocalModels).toBe(false);
    expect(raw.env.backends.onnx.wasm.wasmPaths).toBe("/papergraph-lite/ort/");
    const guarded = raw.env.fetch as (u: string) => Promise<Response>;
    await expect(guarded("https://cdn.jsdelivr.net/npm/x.wasm")).rejects.toBeInstanceOf(OriginNotAllowedError);
  });

  it("reports load progress as a fraction, ending at 1", async () => {
    const { tf, raw } = fakeTransformers();
    const seen: number[] = [];
    const orig = raw.AutoModelForSequenceClassification.from_pretrained;
    raw.AutoModelForSequenceClassification.from_pretrained = async (repo, opts) => {
      (opts.progress_callback as (p: object) => void)({ status: "progress", progress: 40 });
      (opts.progress_callback as (p: object) => void)({ status: "done" });
      return orig(repo, opts);
    };
    await createMedcptScorer(tf, SITE, fetch, (f) => seen.push(f));
    expect(seen).toEqual([0.4, 1]);
  });
});
