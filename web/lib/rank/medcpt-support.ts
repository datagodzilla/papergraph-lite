// SPEC-027 D2: the MedCPT switch shows only when the browser gives a WebGPU adapter that supports `shader-f16`.
// Any other case (no WebGPU, no adapter, no half precision, an error) means no switch and PubMed's order, with no message.

/** The slice of `navigator.gpu` this check uses; no WebGPU type package is needed. */
export type GpuLike = {
  requestAdapter(): Promise<{
    features: { has(name: string): boolean };
    info?: { vendor?: string; architecture?: string };
  } | null>;
};

/** True only when `gpu` yields an adapter with the `shader-f16` feature. Never throws. */
export async function medcptSupported(
  gpu: GpuLike | undefined = (typeof navigator === "undefined" ? undefined : (navigator as unknown as { gpu?: GpuLike }).gpu),
): Promise<boolean> {
  if (!gpu) return false;
  try {
    const adapter = await gpu.requestAdapter();
    return adapter ? adapter.features.has("shader-f16") : false;
  } catch {
    return false;
  }
}
