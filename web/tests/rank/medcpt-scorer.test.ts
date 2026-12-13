// SPEC-025 D1, D5, A1, A2: the scorer that runs inside the MedCPT worker. transformers.js is passed in, so a fake
// stands in for it here and nothing downloads.
import { describe, expect, it } from "vitest";

import { MEDCPT_DTYPE, MEDCPT_REVISION } from "@/lib/config";
import { OriginNotAllowedError } from "@/lib/net";
import { createMedcptScorer, MEDCPT_WARMUP, type TransformersLike } from "@/lib/rank/medcpt-scorer";

const SITE = "https://datagodzilla.github.io";

function fakeTransformers() {
  const calls: { kind: string; repo: string; opts: Record<string, unknown> }[] = [];
  const tokenized: { queries: string[]; pairs: string[]; opts: Record<string, unknown> }[] = [];
  // The load's warm-up pair (SPEC-027 D3) is kept apart, so `tokenized` holds only the real scoring batches.
  const warmups: { queries: string[]; pairs: string[] }[] = [];
  const tf = {
    env: { allowLocalModels: true, fetch: undefined as unknown, backends: { onnx: { wasm: {} as { wasmPaths?: string } } } },
    AutoTokenizer: {
      from_pretrained: async (repo: string, opts: Record<string, unknown>) => {
        calls.push({ kind: "tokenizer", repo, opts });
        return (queries: string[], o: { text_pair: string[] } & Record<string, unknown>) => {
          const isWarmup = queries.length === 1 && queries[0] === MEDCPT_WARMUP.query;
          if (isWarmup) warmups.push({ queries, pairs: o.text_pair });
          else tokenized.push({ queries, pairs: o.text_pair, opts: o });
          return { n: queries.length };
        };
      },
    },
    AutoModelForSequenceClassification: {
      from_pretrained: async (repo: string, opts: Record<string, unknown>) => {
        calls.push({ kind: "model", repo, opts });
        // Starts at -1: the load's one warm-up pair (SPEC-027 D3) takes 0, so later scores count from 1.
        let base = -1;
        return async (inputs: { n: number }) => ({ logits: { data: Float32Array.from({ length: inputs.n }, () => (base += 1)) } });
      },
    },
  };
  return { tf: tf as unknown as TransformersLike, raw: tf, calls, tokenized, warmups };
}

describe("the MedCPT scorer inside the worker (SPEC-025 D1, D5, A2)", () => {
  // SPEC-027 D1: the commit below is the fp16 one (was cfc791bc..., the 8-bit file).
  it("loads the pinned repository at the pinned commit in MEDCPT_DTYPE on WebGPU (AC1)", async () => {
    const { tf, calls } = fakeTransformers();
    await createMedcptScorer(tf, SITE, fetch);
    expect(calls.map((c) => [c.kind, c.repo, c.opts.revision])).toEqual([
      ["tokenizer", "datagodzilla/MedCPT-Cross-Encoder-ONNX", "df98c9787f19058d557407b362beff54e608c0b0"],
      ["model", "datagodzilla/MedCPT-Cross-Encoder-ONNX", "df98c9787f19058d557407b362beff54e608c0b0"],
    ]);
    expect(calls[1].opts).toMatchObject({ revision: MEDCPT_REVISION, dtype: MEDCPT_DTYPE, device: "webgpu" });
  });

  it("runs one warm-up call on MEDCPT_WARMUP before it resolves, and reports progress 1 after it (D3)", async () => {
    const { tf, raw, tokenized, warmups } = fakeTransformers();
    const events: string[] = [];
    const orig = raw.AutoModelForSequenceClassification.from_pretrained;
    raw.AutoModelForSequenceClassification.from_pretrained = async (repo, opts) => {
      (opts.progress_callback as (p: object) => void)({ status: "progress", progress: 100 });
      const model = await orig(repo, opts);
      return (async (inputs: { n: number }) => {
        events.push("model-call");
        return model(inputs);
      }) as typeof model;
    };
    await createMedcptScorer(tf, SITE, fetch, (f) => events.push(`progress:${f}`));
    expect(tokenized).toHaveLength(0);
    expect(warmups).toHaveLength(1);
    expect(warmups[0].queries).toEqual([MEDCPT_WARMUP.query]);
    expect(warmups[0].pairs).toEqual([MEDCPT_WARMUP.text]);
    expect(events.indexOf("model-call")).toBeGreaterThanOrEqual(0);
    const firstOne = events.indexOf("progress:1");
    expect(firstOne).toBeGreaterThan(events.indexOf("model-call"));
    expect(events.filter((e) => e === "progress:1")).toHaveLength(1);
    expect(events[events.length - 1]).toBe("progress:1");
  });

  it("rejects the load when the warm-up call fails", async () => {
    const { tf, raw } = fakeTransformers();
    raw.AutoModelForSequenceClassification.from_pretrained = async () => (async () => Promise.reject(new Error("gpu lost"))) as never;
    await expect(createMedcptScorer(tf, SITE, fetch)).rejects.toThrow("gpu lost");
  });

  it("refuses to load when the ONNX runtime path can't be set, and fetches nothing (M4 fail closed)", async () => {
    const { tf, raw, calls } = fakeTransformers();
    (raw.env.backends.onnx as { wasm?: unknown }).wasm = undefined;
    await expect(createMedcptScorer(tf, SITE, fetch)).rejects.toThrow(/runtime path/);
    expect(calls).toEqual([]);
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
