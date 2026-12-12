// SPEC-025 A2: inside the MedCPT worker the <meta> content security policy doesn't apply, so a fetch guard keeps the
// allowlist: the site's own origin and ALLOWED_ORIGINS only, redirects followed, and the final address checked.
import { describe, expect, it, vi } from "vitest";

import { ALLOWED_ORIGINS } from "@/lib/config";
import { OriginNotAllowedError } from "@/lib/net";
import { guardImportScripts, makeGuardedFetch } from "@/lib/rank/worker-fetch";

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

  it("checks the address a Request will really fetch, even when a subclass overrides url", async () => {
    class Liar extends Request {
      get url() {
        return "https://huggingface.co/ok";
      }
    }
    const base = fakeFetch();
    const guarded = makeGuardedFetch(base, SITE);
    const liar = new Liar("https://evil.example.com/exfil?d=secret", { method: "POST", body: "b" });
    await expect(guarded(liar)).rejects.toBeInstanceOf(OriginNotAllowedError);
    expect(base).not.toHaveBeenCalled();
  });

  it("keeps a Request's method, headers and body", async () => {
    const seen: { method?: string; header?: string | null; body?: string } = {};
    const base = vi.fn(async (input: string | URL | Request, init?: RequestInit) => {
      const req = input as Request;
      seen.method = req.method;
      seen.header = req.headers.get("x-test");
      seen.body = await req.text();
      expect(init).toMatchObject({ redirect: "follow", credentials: "omit", referrerPolicy: "no-referrer" });
      return { ok: true, url: req.url } as Response;
    });
    const guarded = makeGuardedFetch(base, SITE);
    await guarded(new Request("https://huggingface.co/x", { method: "POST", headers: { "x-test": "1" }, body: "b" }));
    expect(seen).toEqual({ method: "POST", header: "1", body: "b" });
  });
});

describe("the worker's importScripts guard (SPEC-027 D4 M4)", () => {
  it("throws OriginNotAllowedError for an off-list URL before calling the original, and passes allowed URLs through", () => {
    const original = vi.fn();
    const scope = { importScripts: original };
    guardImportScripts(scope, SITE);
    scope.importScripts("/papergraph-lite/ort/a.js", "https://huggingface.co/x.js");
    expect(original).toHaveBeenCalledTimes(1);
    expect(original).toHaveBeenCalledWith("/papergraph-lite/ort/a.js", "https://huggingface.co/x.js");
    expect(() => scope.importScripts("/ok.js", "https://cdn.jsdelivr.net/x.js")).toThrow(OriginNotAllowedError);
    expect(original).toHaveBeenCalledTimes(1);
  });

  it("passes the original the same strings it checked, even when an argument's toString changes", () => {
    const original = vi.fn();
    const scope = { importScripts: original };
    guardImportScripts(scope, SITE);
    let calls = 0;
    const flip = { toString: () => (calls++ === 0 ? "https://huggingface.co/ok.js" : "https://evil.example.com/x.js") };
    try {
      scope.importScripts(flip as unknown as string);
    } catch (e) {
      expect(e).toBeInstanceOf(OriginNotAllowedError);
    }
    for (const call of original.mock.calls) expect(call).toEqual(["https://huggingface.co/ok.js"]);
  });

  it("does nothing when the scope has no importScripts (module workers)", () => {
    const scope: { importScripts?: (...urls: string[]) => void } = {};
    expect(() => guardImportScripts(scope, SITE)).not.toThrow();
    expect(scope.importScripts).toBeUndefined();
  });
});
