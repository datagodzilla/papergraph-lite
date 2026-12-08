import { afterEach, describe, expect, it, vi } from "vitest";

import { ModelError, createFakeModel, createWebLlmModel, hasWebGpu } from "../../lib/answer/model";

const state = vi.hoisted(() => ({ loaded: 0, create: null as null | ((...a: never[]) => unknown) }));
vi.mock("@mlc-ai/web-llm", () => {
  state.loaded += 1;
  return { CreateMLCEngine: (...a: unknown[]) => state.create?.(...(a as never[])) };
});

const msgs = [{ role: "user" as const, content: "hi" }];

describe("createFakeModel", () => {
  it("returns its replies in order, then throws", async () => {
    const m = createFakeModel(["one", "two"]);
    await m.load(() => {});
    expect(await m.generate(msgs, { maxTokens: 10 })).toBe("one");
    expect(await m.generate(msgs, { maxTokens: 10 })).toBe("two");
    await expect(m.generate(msgs, { maxTokens: 10 })).rejects.toThrow();
  });
});

describe("createWebLlmModel", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("does not import @mlc-ai/web-llm until load() is called", async () => {
    vi.stubGlobal("navigator", { gpu: {} });
    const create = vi.fn(async (arg: { max_tokens: number; messages: unknown }) => {
      void arg;
      return { choices: [{ message: { content: "reply" } }] };
    });
    const engine = {
      chat: { completions: { create } },
      interruptGenerate: vi.fn(),
    };
    state.create = vi.fn(async (_id: string, cfg: { initProgressCallback: (p: { progress: number }) => void }) => {
      cfg.initProgressCallback({ progress: 0.5 });
      return engine;
    });
    const m = createWebLlmModel("model-id-x");
    expect(state.loaded).toBe(0);
    const seen: number[] = [];
    await m.load((f) => seen.push(f));
    expect(state.loaded).toBe(1);
    expect(seen).toContain(0.5);
    expect(await m.generate(msgs, { maxTokens: 7 })).toBe("reply");
    const arg = create.mock.calls[0][0];
    expect(arg.max_tokens).toBe(7);
    expect(arg.messages).toEqual(msgs);
  });

  it("throws no_webgpu without importing when WebGPU is missing", async () => {
    vi.stubGlobal("navigator", {});
    const before = state.loaded;
    await expect(createWebLlmModel("m").load(() => {})).rejects.toMatchObject({ code: "no_webgpu" });
    expect(state.loaded).toBe(before);
    expect(hasWebGpu()).toBe(false);
  });

  it("maps out-of-memory and other failures to ModelError codes", async () => {
    vi.stubGlobal("navigator", { gpu: {} });
    state.create = async () => {
      throw new Error("Out of memory: device lost");
    };
    const oom = await createWebLlmModel("m").load(() => {}).catch((e) => e);
    expect(oom).toBeInstanceOf(ModelError);
    expect(oom.code).toBe("out_of_memory");
    state.create = async () => {
      throw new Error("network down");
    };
    await expect(createWebLlmModel("m").load(() => {})).rejects.toMatchObject({ code: "load_failed" });
  });

  it.each([
    ["WebGPUNotAvailableError", "no_webgpu"],
    ["WebGPUNotFoundError", "no_webgpu"],
    ["ShaderF16SupportError", "no_webgpu"],
    ["FeatureSupportError", "no_webgpu"],
    ["DeviceLostError", "out_of_memory"],
    ["IntegrityError", "load_failed"],
    ["SomeOtherError", "load_failed"],
  ])("maps WebLLM error name %s to %s", async (name, code) => {
    vi.stubGlobal("navigator", { gpu: {} });
    state.create = async () => {
      const e = new Error("details that must not decide the code");
      e.name = name;
      throw e;
    };
    await expect(createWebLlmModel("m").load(() => {})).rejects.toMatchObject({ code });
  });

  it("the name wins over the message", async () => {
    vi.stubGlobal("navigator", { gpu: {} });
    state.create = async () => {
      const e = new Error("out of memory");
      e.name = "WebGPUNotFoundError";
      throw e;
    };
    await expect(createWebLlmModel("m").load(() => {})).rejects.toMatchObject({ code: "no_webgpu" });
  });

  it("falls back to the message for an unnamed out-of-memory error, but not on the bare word memory", async () => {
    vi.stubGlobal("navigator", { gpu: {} });
    state.create = async () => {
      throw new Error("Failed to allocate buffer");
    };
    await expect(createWebLlmModel("m").load(() => {})).rejects.toMatchObject({ code: "out_of_memory" });
    state.create = async () => {
      throw new Error("could not read the memory manifest");
    };
    await expect(createWebLlmModel("m").load(() => {})).rejects.toMatchObject({ code: "load_failed" });
  });

  it("unloads the engine and throws AbortError when aborted during load", async () => {
    vi.stubGlobal("navigator", { gpu: {} });
    const ctl = new AbortController();
    const unload = vi.fn(async () => {});
    state.create = async () => {
      ctl.abort(); // the download finishes after the abort
      return { unload };
    };
    const m = createWebLlmModel("m");
    await expect(m.load(() => {}, ctl.signal)).rejects.toMatchObject({ name: "AbortError" });
    expect(unload).toHaveBeenCalledTimes(1);
    await expect(m.generate(msgs, { maxTokens: 1 })).rejects.toMatchObject({ code: "load_failed" });
  });

  it("still throws AbortError when unload itself fails", async () => {
    vi.stubGlobal("navigator", { gpu: {} });
    const ctl = new AbortController();
    state.create = async () => {
      ctl.abort();
      return {
        unload: async () => {
          throw new Error("unload broke");
        },
      };
    };
    await expect(createWebLlmModel("m").load(() => {}, ctl.signal)).rejects.toMatchObject({ name: "AbortError" });
  });

  it("a second load() keeps the first engine and does not create another", async () => {
    vi.stubGlobal("navigator", { gpu: {} });
    const create = vi.fn(async () => ({ unload: vi.fn(async () => {}) }));
    state.create = create;
    const m = createWebLlmModel("m");
    await m.load(() => {});
    await m.load(() => {});
    expect(create).toHaveBeenCalledTimes(1);
  });

  it("generate before load throws a load_failed ModelError", async () => {
    await expect(createWebLlmModel("m").generate(msgs, { maxTokens: 1 })).rejects.toMatchObject({ code: "load_failed" });
  });

  it("hasWebGpu is true when navigator.gpu exists", () => {
    vi.stubGlobal("navigator", { gpu: {} });
    expect(hasWebGpu()).toBe(true);
  });
});
