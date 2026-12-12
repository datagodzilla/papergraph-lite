// SPEC-025 A2: inside the MedCPT worker the <meta> content security policy doesn't apply, so a fetch guard keeps the
// allowlist: the site's own origin and ALLOWED_ORIGINS only, redirects followed, and the final address checked.
import { describe, expect, it, vi } from "vitest";

import { ALLOWED_ORIGINS } from "@/lib/config";
import { OriginNotAllowedError } from "@/lib/net";
import { makeGuardedFetch } from "@/lib/rank/worker-fetch";

const SITE = "https://datagodzilla.github.io";

function fakeFetch(finalUrl?: string) {
  return vi.fn(async (input: string | URL | Request) => {
    const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    return { ok: true, url: finalUrl ?? url } as Response;
  });
}

describe("the MedCPT worker's fetch guard (SPEC-025 A2)", () => {
  it("allows the model host and the site's own files, with redirects followed and no credentials", async () => {
    const base = fakeFetch();
    const guarded = makeGuardedFetch(base, SITE);
    await guarded("https://huggingface.co/datagodzilla/MedCPT-Cross-Encoder-ONNX/resolve/x/config.json");
    await guarded("/papergraph-lite/ort/ort-wasm-simd-threaded.jsep.wasm");
    expect(base).toHaveBeenCalledTimes(2);
    expect(base.mock.calls[1][0]).toBe(`${SITE}/papergraph-lite/ort/ort-wasm-simd-threaded.jsep.wasm`);
    for (const [, init] of base.mock.calls as unknown as [unknown, RequestInit][]) {
      expect(init).toMatchObject({ redirect: "follow", credentials: "omit", referrerPolicy: "no-referrer" });
    }
  });

  it("allows every origin on the allowlist and accepts URL and Request inputs", async () => {
    const base = fakeFetch();
    const guarded = makeGuardedFetch(base, SITE);
    for (const origin of ALLOWED_ORIGINS) await guarded(new URL("/x", origin));
    await guarded(new Request("https://huggingface.co/x"));
    expect(base).toHaveBeenCalledTimes(ALLOWED_ORIGINS.length + 1);
  });

  it("rejects an off-list address before any request is made", async () => {
    const base = fakeFetch();
    const guarded = makeGuardedFetch(base, SITE);
    await expect(guarded("https://cdn.jsdelivr.net/npm/onnxruntime-web/dist/ort.wasm")).rejects.toBeInstanceOf(OriginNotAllowedError);
    await expect(guarded("not a url at all", undefined)).resolves.toBeDefined(); // relative to the site: allowed
    expect(base.mock.calls.map((c) => String(c[0]))).not.toContain("https://cdn.jsdelivr.net/npm/onnxruntime-web/dist/ort.wasm");
  });

  it("follows Hugging Face's redirect to its storage host, which is on the list", async () => {
    const guarded = makeGuardedFetch(fakeFetch("https://us.aws.cdn.hf.co/repos/ab/cd/blob"), SITE);
    await expect(guarded("https://huggingface.co/x/resolve/y/onnx/model_quantized.onnx")).resolves.toMatchObject({ ok: true });
  });

  it("rejects a response whose redirect ended off the list", async () => {
    const guarded = makeGuardedFetch(fakeFetch("https://evil.example.com/model.onnx"), SITE);
    await expect(guarded("https://huggingface.co/x/resolve/y/onnx/model_quantized.onnx")).rejects.toBeInstanceOf(OriginNotAllowedError);
  });
});
