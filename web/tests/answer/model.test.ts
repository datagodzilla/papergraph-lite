import { afterEach, describe, expect, it, vi } from "vitest";

import { ModelError, createFakeModel, createWebLlmModel, hasWebGpu, modelErrorCode } from "../../lib/answer/model";
import { DRAFT_SCHEMA } from "../../lib/answer/prompt";

const state = vi.hoisted(() => ({ loaded: 0, create: null as null | ((...a: never[]) => unknown) }));
vi.mock("@mlc-ai/web-llm", () => {
  state.loaded += 1;
  return { CreateMLCEngine: (...a: unknown[]) => state.create?.(...(a as never[])) };
});

const msgs = [{ role: "user" as const, content: "hi" }];

describe("createFakeModel onStart (SPEC-031 D9)", () => {
  it("calls onStart once per generate, and not at all when the signal is already aborted", async () => {
    const m = createFakeModel(["one", "two"]);
    const onStart = vi.fn();
    await m.generate(msgs, { maxTokens: 10, onStart });
    expect(onStart).toHaveBeenCalledTimes(1);
    await m.generate(msgs, { maxTokens: 10, onStart });
    expect(onStart).toHaveBeenCalledTimes(2);
    const ctl = new AbortController();
    ctl.abort();
    await expect(m.generate(msgs, { maxTokens: 10, onStart, signal: ctl.signal })).rejects.toMatchObject({ name: "AbortError" });
    expect(onStart).toHaveBeenCalledTimes(2);
  });
});

describe("createFakeModel", () => {
  it("returns its replies in order, then throws", async () => {
    const m = createFakeModel(["one", "two"]);
    await m.load(() => {});
    expect(await m.generate(msgs, { maxTokens: 10 })).toBe("one");
    expect(await m.generate(msgs, { maxTokens: 10 })).toBe("two");
    await expect(m.generate(msgs, { maxTokens: 10 })).rejects.toThrow();
  });
});

describe("createFakeModel: abort and failure options (Task 4 carry-ins)", () => {
  it("a hanging fake never resolves but rejects with AbortError when aborted", async () => {
    const m = createFakeModel([], { hang: true });
    const ctl = new AbortController();
    const p = m.generate(msgs, { maxTokens: 10, signal: ctl.signal });
    ctl.abort();
    await expect(p).rejects.toMatchObject({ name: "AbortError" });
  });

  it("a fake given an already-aborted signal rejects with AbortError", async () => {
    const m = createFakeModel(["one"]);
    const ctl = new AbortController();
    ctl.abort();
    await expect(m.generate(msgs, { maxTokens: 10, signal: ctl.signal })).rejects.toMatchObject({ name: "AbortError" });
  });

  it("can fail on load or on generate with the error it is given", async () => {
    const boom = new Error("boom");
    await expect(createFakeModel([], { loadError: boom }).load(() => {})).rejects.toBe(boom);
    await expect(createFakeModel(["x"], { generateError: boom }).generate(msgs, { maxTokens: 1 })).rejects.toBe(boom);
  });
});

describe("modelErrorCode", () => {
  const named = (name: string) => Object.assign(new Error("x"), { name });
  it("keeps a ModelError's own code", () => {
    expect(modelErrorCode(new ModelError("no_webgpu"))).toBe("no_webgpu");
  });
  it("maps WebLLM error names and out-of-memory wording", () => {
    expect(modelErrorCode(named("DeviceLostError"))).toBe("out_of_memory");
    expect(modelErrorCode(named("WebGPUNotAvailableError"))).toBe("no_webgpu");
    expect(modelErrorCode(new Error("Failed to allocate buffer"))).toBe("out_of_memory");
  });
  it("maps anything else to load_failed", () => {
    expect(modelErrorCode(new Error("network"))).toBe("load_failed");
    expect(modelErrorCode("odd")).toBe("load_failed");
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

  // ISSUE-019: 3 of 10 live answers ended unreadable; JSON mode with the Draft schema constrains the decoder.
  it("asks WebLLM for JSON in the Draft shape", async () => {
    vi.stubGlobal("navigator", { gpu: {} });
    const create = vi.fn(async (arg: { response_format?: { type?: string; schema?: string } }) => {
      void arg;
      return { choices: [{ message: { content: "{}" } }] };
    });
    state.create = vi.fn(async () => ({ chat: { completions: { create } }, interruptGenerate: vi.fn() }));
    const m = createWebLlmModel("model-id-json");
    await m.load(() => {});
    await m.generate(msgs, { maxTokens: 7 });
    expect(create.mock.calls[0][0].response_format).toEqual({ type: "json_object", schema: DRAFT_SCHEMA });
  });

  it("passes a given schema to response_format and keeps DRAFT_SCHEMA by default", async () => {
    vi.stubGlobal("navigator", { gpu: {} });
    const create = vi.fn(async (arg: { response_format?: { type?: string; schema?: string } }) => {
      void arg;
      return { choices: [{ message: { content: "{}" } }] };
    });
    state.create = vi.fn(async () => ({ chat: { completions: { create } }, interruptGenerate: vi.fn() }));
    const m = createWebLlmModel("model-id-schema");
    await m.load(() => {});
    await m.generate(msgs, { maxTokens: 7, schema: '{"type":"object"}' });
    await m.generate(msgs, { maxTokens: 7 });
    expect(create.mock.calls[0][0].response_format).toEqual({ type: "json_object", schema: '{"type":"object"}' });
    expect(create.mock.calls[1][0].response_format).toEqual({ type: "json_object", schema: DRAFT_SCHEMA });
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

  // ISSUE-030: the live metrics run failed with a bare load_failed, because the adapter dropped WebLLM's own error.
  it("keeps WebLLM's own error name and message as detail, and leaves the message as the code (ISSUE-030)", async () => {
    vi.stubGlobal("navigator", { gpu: {} });
    state.create = async () => {
      const e = new Error("Failed to fetch params_shard_3.bin");
      e.name = "NetworkError";
      throw e;
    };
    const err = await createWebLlmModel("m").load(() => {}).catch((e) => e);
    expect(err).toBeInstanceOf(ModelError);
    expect(err.code).toBe("load_failed");
    expect(err.detail).toBe("NetworkError: Failed to fetch params_shard_3.bin");
    expect(err.message).toBe("load_failed");
  });

  it("detail covers a thrown non-Error and is cut to 500 characters (ISSUE-030)", async () => {
    vi.stubGlobal("navigator", { gpu: {} });
    state.create = async () => {
      throw "odd";
    };
    expect((await createWebLlmModel("m").load(() => {}).catch((e) => e)).detail).toBe("odd");
    state.create = async () => {
      throw new Error("x".repeat(2000));
    };
    expect((await createWebLlmModel("m").load(() => {}).catch((e) => e)).detail).toHaveLength(500);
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

  describe("overlapping loads share one engine", () => {
    function setup() {
      vi.stubGlobal("navigator", { gpu: {} });
      let finish!: () => void;
      const gate = new Promise<void>((r) => (finish = r));
      const unload = vi.fn(async () => {});
      const engine = { unload, chat: { completions: { create: vi.fn(async () => ({ choices: [{ message: { content: "ok" } }] })) } }, interruptGenerate: vi.fn() };
      const create = vi.fn(async () => {
        await gate;
        return engine;
      });
      state.create = create;
      return { create, unload, finish };
    }

    it("two load() calls in flight create one engine", async () => {
      const { create, finish } = setup();
      const m = createWebLlmModel("m");
      const a = m.load(() => {});
      const b = m.load(() => {});
      finish();
      await Promise.all([a, b]);
      expect(create).toHaveBeenCalledTimes(1);
      expect(await m.generate(msgs, { maxTokens: 1 })).toBe("ok");
    });

    it("aborting the first caller does not unload the engine the second is waiting for", async () => {
      const { create, unload, finish } = setup();
      const m = createWebLlmModel("m");
      const ctl = new AbortController();
      const a = m.load(() => {}, ctl.signal);
      const b = m.load(() => {});
      ctl.abort();
      finish();
      await expect(a).rejects.toMatchObject({ name: "AbortError" });
      await expect(b).resolves.toBeUndefined();
      expect(create).toHaveBeenCalledTimes(1);
      expect(unload).not.toHaveBeenCalled();
      expect(await m.generate(msgs, { maxTokens: 1 })).toBe("ok");
    });

    it("a caller that aborted stops receiving progress; the others keep receiving it", async () => {
      vi.stubGlobal("navigator", { gpu: {} });
      let report!: (p: { progress: number }) => void;
      let finish!: () => void;
      const gate = new Promise<void>((r) => (finish = r));
      state.create = async (_id: string, cfg: { initProgressCallback: (p: { progress: number }) => void }) => {
        report = cfg.initProgressCallback;
        await gate;
        return { unload: vi.fn(async () => {}) };
      };
      const m = createWebLlmModel("m");
      const ctl = new AbortController();
      const first: number[] = [];
      const second: number[] = [];
      const a = m.load((f) => first.push(f), ctl.signal);
      const b = m.load((f) => second.push(f));
      await vi.waitFor(() => expect(report).toBeTypeOf("function"));
      report({ progress: 0.2 });
      ctl.abort();
      report({ progress: 0.6 });
      finish();
      await expect(a).rejects.toMatchObject({ name: "AbortError" });
      await b;
      expect(first).toEqual([0.2]);
      expect(second).toEqual([0.2, 0.6]);
    });

    it("when every caller aborted, the engine is unloaded", async () => {
      const { unload, finish } = setup();
      const m = createWebLlmModel("m");
      const c1 = new AbortController();
      const c2 = new AbortController();
      const a = m.load(() => {}, c1.signal);
      const b = m.load(() => {}, c2.signal);
      c1.abort();
      c2.abort();
      finish();
      await expect(a).rejects.toMatchObject({ name: "AbortError" });
      await expect(b).rejects.toMatchObject({ name: "AbortError" });
      expect(unload).toHaveBeenCalledTimes(1);
    });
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
