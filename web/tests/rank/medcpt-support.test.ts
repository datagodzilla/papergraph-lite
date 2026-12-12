// SPEC-027 D2, AC2: the MedCPT switch needs a WebGPU adapter with shader-f16.
import { describe, expect, it } from "vitest";

import { medcptSupported, type GpuLike } from "@/lib/rank/medcpt-support";

const gpuWith = (features: string[]): GpuLike => ({
  requestAdapter: async () => ({ features: { has: (n: string) => features.includes(n) } }),
});

describe("medcptSupported (SPEC-027 D2)", () => {
  it("true with an adapter that has shader-f16", async () => {
    await expect(medcptSupported(gpuWith(["shader-f16"]))).resolves.toBe(true);
  });

  it("false without navigator.gpu", async () => {
    await expect(medcptSupported(undefined)).resolves.toBe(false);
  });

  it("false when the adapter lacks shader-f16", async () => {
    await expect(medcptSupported(gpuWith(["timestamp-query"]))).resolves.toBe(false);
  });

  it("false when requestAdapter returns null or throws (Review Focus 4)", async () => {
    await expect(medcptSupported({ requestAdapter: async () => null })).resolves.toBe(false);
    await expect(
      medcptSupported({
        requestAdapter: async () => {
          throw new Error("no adapter");
        },
      }),
    ).resolves.toBe(false);
  });
});
