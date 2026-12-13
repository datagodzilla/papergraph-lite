// @vitest-environment jsdom
// SPEC-001 R10, R20 and SPEC-025 D2, D9 (AC3, AC4): the "Rank with MedCPT" switch. It is absent unless the test-only
// flag is set; it loads the scorer only when turned on; its label says which order is in use; a failure or a stale
// result never hides papers. The scorer here is a fake: nothing downloads a model.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { MEDCPT_EVAL_HOOK, RankedResults, type MedcptEvalHook } from "@/components/results/rank-switch";
import type { ArticleView } from "@/lib/graph";
import type { PairScorer } from "@/lib/rank/medcpt";
import { makeSharedLoader } from "@/lib/rank/shared-loader";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const LABEL_PUBMED = "Order: PubMed's";
const LABEL_MEDCPT = "Order: MedCPT (top 50)";
const LABEL_FALLBACK = "Order: PubMed's (MedCPT didn't load)";

function papers(n: number): ArticleView[] {
  return Array.from({ length: n }, (_, i) => ({
    record: {
      pmid: String(2000 + i),
      title: `Synthetic paper ${2000 + i}`,
      titleSource: "article",
      abstract: [{ label: null, text: `Synthetic abstract ${2000 + i}.` }],
      mesh: [],
      keywords: [],
      articleTypes: [],
      journal: "Invented Journal",
      year: 2024,
      retracted: false,
    },
    rank: i + 1,
    sentences: [],
    top: [],
    criteria: [],
    metrics: [],
    studyType: { label: "Unclassified", source: null },
    citations: null,
  })) as unknown as ArticleView[];
}

/** Reverses PubMed's order: the last paper scores highest. */
const reverse: PairScorer = async (_q, texts) => texts.map((_, i) => i);

let host: HTMLElement;
let root: Root;

const render = (loadScorer: () => Promise<PairScorer>, articles = papers(3)) =>
  act(async () => {
    root.render(
      createElement(RankedResults, {
        question: "synthetic question",
        articles,
        loadScorer,
        render: (shown: ArticleView[]) =>
          createElement("ol", { "data-testid": "list" }, shown.map((a) => createElement("li", { key: a.record.pmid }, a.record.pmid))),
      }),
    );
  });
const order = () => [...host.querySelectorAll('[data-testid="list"] li')].map((li) => li.textContent);
const toggle = () => host.querySelector('input[type="checkbox"]') as HTMLInputElement | null;
const flip = () => act(async () => toggle()!.click());

/** jsdom has no WebGPU: tests define navigator.gpu themselves (SPEC-027 D2). */
const setGpu = (gpu: unknown) => Object.defineProperty(navigator, "gpu", { value: gpu, configurable: true });
const f16Gpu = { requestAdapter: async () => ({ features: { has: (n: string) => n === "shader-f16" } }) };

beforeEach(() => {
  setGpu(f16Gpu);
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
});
afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
  vi.unstubAllEnvs();
  setGpu(undefined);
});

describe("RankedResults with the switch off (deployed builds)", () => {
  it("shows no switch and no order label, keeps PubMed's order, and never loads the scorer", async () => {
    vi.stubEnv("NEXT_PUBLIC_TEST_MEDCPT", "");
    const load = vi.fn(async () => reverse);
    await render(load);
    expect(toggle()).toBeNull();
    expect(host.textContent).not.toContain("Order:");
    expect(order()).toEqual(["2000", "2001", "2002"]);
    expect(load).not.toHaveBeenCalled();
  });
});

describe("RankedResults with the test-only flag (SPEC-025 D9)", () => {
  beforeEach(() => vi.stubEnv("NEXT_PUBLIC_TEST_MEDCPT", "1"));

  it("starts in PubMed's order with its label, and loads nothing before the switch is turned on", async () => {
    const load = vi.fn(async () => reverse);
    await render(load);
    expect(toggle()?.checked).toBe(false);
    expect(host.textContent).toContain("Rank with MedCPT");
    expect(host.textContent).toContain(LABEL_PUBMED);
    expect(order()).toEqual(["2000", "2001", "2002"]);
    expect(load).not.toHaveBeenCalled();
  });

  it("turning it on reorders the papers and shows the MedCPT label", async () => {
    await render(async () => reverse);
    await flip();
    expect(order()).toEqual(["2002", "2001", "2000"]);
    expect(host.textContent).toContain(LABEL_MEDCPT);
  });

  it("turning it off again goes back to PubMed's order and label", async () => {
    await render(async () => reverse);
    await flip();
    await flip();
    expect(order()).toEqual(["2000", "2001", "2002"]);
    expect(host.textContent).toContain(LABEL_PUBMED);
    expect(host.textContent).not.toContain(LABEL_MEDCPT);
  });

  it("a scorer that fails to load gives PubMed's order with the fallback label, and every paper stays (R20)", async () => {
    await render(async () => Promise.reject(new Error("model failed")));
    await flip();
    expect(order()).toEqual(["2000", "2001", "2002"]);
    expect(host.textContent).toContain(LABEL_FALLBACK);
  });

  it("a load that never finishes shows the fallback label after the injected budget, and the next switch-on starts a new load (AC3)", async () => {
    vi.useFakeTimers();
    try {
      let calls = 0;
      const neverLoad = () => {
        calls += 1;
        return new Promise<PairScorer>(() => undefined);
      };
      await render(makeSharedLoader(neverLoad, 5000));
      await flip();
      expect(host.textContent).not.toContain(LABEL_FALLBACK);
      await act(async () => {
        await vi.advanceTimersByTimeAsync(5000);
      });
      expect(host.textContent).toContain(LABEL_FALLBACK);
      expect(order()).toEqual(["2000", "2001", "2002"]);
      await flip(); // off
      await flip(); // on again
      expect(calls).toBe(2);
    } finally {
      vi.useRealTimers();
    }
  });

  it("turning it off before the scorer finishes keeps PubMed's order when the late result arrives (Review Focus 2)", async () => {
    let release!: (s: PairScorer) => void;
    const slow = new Promise<PairScorer>((resolve) => (release = resolve));
    await render(() => slow);
    await flip(); // on: waiting for the model
    await flip(); // off before it arrives
    await act(async () => release(reverse));
    expect(order()).toEqual(["2000", "2001", "2002"]);
    expect(host.textContent).toContain(LABEL_PUBMED);
    expect(host.textContent).not.toContain(LABEL_MEDCPT);
  });

  it("new citation counts for the same papers keep MedCPT's order (a new array, same PMIDs)", async () => {
    const first = papers(3);
    await render(async () => reverse, first);
    await flip();
    const updated = first.map((a) => ({ ...a, citations: 7 }));
    await render(async () => reverse, updated);
    expect(order()).toEqual(["2002", "2001", "2000"]);
  });
});

describe("RankedResults without shader-f16 WebGPU (SPEC-027 D2, AC2)", () => {
  beforeEach(() => vi.stubEnv("NEXT_PUBLIC_TEST_MEDCPT", "1"));

  const expectNoSwitch = (load: ReturnType<typeof vi.fn>) => {
    expect(toggle()).toBeNull();
    expect(host.textContent).not.toContain("Rank with MedCPT");
    expect(host.textContent).not.toContain("Order:");
    expect(order()).toEqual(["2000", "2001", "2002"]);
    expect(load).not.toHaveBeenCalled();
  };

  it("no WebGPU: no switch and no order label, PubMed's order, scorer never loaded (AC2)", async () => {
    setGpu(undefined);
    const load = vi.fn(async () => reverse);
    await render(load);
    expectNoSwitch(load);
  });

  it("WebGPU without shader-f16: the same (AC2)", async () => {
    setGpu({ requestAdapter: async () => ({ features: { has: () => false } }) });
    const load = vi.fn(async () => reverse);
    await render(load);
    expectNoSwitch(load);
  });
});

describe("the MedCPT eval hooks (M3 Task 4 live spec)", () => {
  const hook = () => (window as unknown as Record<string, MedcptEvalHook | undefined>)[MEDCPT_EVAL_HOOK];
  const label = () => host.querySelector('[data-testid="rank-order"]') as HTMLElement | null;

  it("deployed builds expose no scoring hook", async () => {
    vi.stubEnv("NEXT_PUBLIC_TEST_MEDCPT", "");
    await render(async () => reverse);
    expect(hook()).toBeUndefined();
  });

  it("the eval build exposes a hook that scores pairs with the same loader, and removes it on unmount", async () => {
    vi.stubEnv("NEXT_PUBLIC_TEST_MEDCPT", "1");
    const scorer: PairScorer = async (q, texts) => texts.map((t) => (q === "q" ? t.length : -1));
    const load = vi.fn(async () => scorer);
    await render(load);
    expect(load).not.toHaveBeenCalled();
    await expect(hook()!.score("q", ["ab", "abcd"])).resolves.toEqual([2, 4]);
    expect(load).toHaveBeenCalledTimes(1);
    await act(async () => root.unmount());
    expect(hook()).toBeUndefined();
    root = createRoot(host); // afterEach unmounts again
  });

  it("the eval build in a browser without shader-f16 WebGPU exposes no hook (M6)", async () => {
    vi.stubEnv("NEXT_PUBLIC_TEST_MEDCPT", "1");
    setGpu({ requestAdapter: async () => ({ features: { has: () => false } }) });
    await render(async () => reverse);
    expect(hook()).toBeUndefined();
  });

  it("the MedCPT label carries the scoring time after load; PubMed's and the fallback label carry none", async () => {
    vi.stubEnv("NEXT_PUBLIC_TEST_MEDCPT", "1");
    await render(async () => reverse);
    expect(label()!.hasAttribute("data-rank-ms")).toBe(false);
    await flip();
    expect(label()!.textContent).toBe(LABEL_MEDCPT);
    expect(label()!.getAttribute("data-rank-ms")).toMatch(/^\d+$/);
    const ms = Number(label()!.getAttribute("data-rank-ms"));
    expect(Number.isFinite(ms) && ms >= 0).toBe(true);
    await flip();
    expect(label()!.hasAttribute("data-rank-ms")).toBe(false);
  });

  it("a failed load gives the fallback label with no scoring time", async () => {
    vi.stubEnv("NEXT_PUBLIC_TEST_MEDCPT", "1");
    await render(async () => Promise.reject(new Error("model failed")));
    await flip();
    expect(label()!.textContent).toBe(LABEL_FALLBACK);
    expect(label()!.hasAttribute("data-rank-ms")).toBe(false);
  });
});

describe("where the MedCPT model library is loaded (SPEC-025 D1, D2, A2)", () => {
  // The loader's behaviour moved with A2: tests/rank/medcpt-model.test.ts (the page's worker client, including the
  // unpinned refusal) and tests/rank/medcpt-scorer.test.ts (pinned repository, commit and fp16 file (SPEC-027 D1), batches).
  it("transformers.js is imported only in the worker, lib/rank/medcpt.worker.ts, and only with a dynamic import()", () => {
    const files: string[] = [];
    const walk = (dir: string) => {
      for (const name of readdirSync(dir)) {
        const p = join(dir, name);
        if (statSync(p).isDirectory()) walk(p);
        else if (/\.(ts|tsx|mjs|js)$/.test(name)) files.push(p);
      }
    };
    for (const d of ["app", "components", "lib"]) walk(join(process.cwd(), d));
    const users = files.filter((f) => readFileSync(f, "utf8").includes("@huggingface/transformers"));
    expect(users.map((f) => f.slice(process.cwd().length + 1))).toEqual([join("lib", "rank", "medcpt.worker.ts")]);
    const src = readFileSync(users[0], "utf8");
    expect(src).toMatch(/import\(\s*"@huggingface\/transformers"\s*\)/);
    expect(src).not.toMatch(/^\s*import\s[^(]*from\s+"@huggingface\/transformers"/m);
  });

  it("the worker installs both guards before transformers.js loads", () => {
    const src = readFileSync(join(process.cwd(), "lib", "rank", "medcpt.worker.ts"), "utf8");
    const load = src.indexOf("import(");
    const importScriptsGuard = src.indexOf("guardImportScripts(");
    const fetchGuard = src.indexOf("scope.fetch =");
    expect(load).toBeGreaterThan(-1);
    expect(importScriptsGuard).toBeGreaterThan(-1);
    expect(fetchGuard).toBeGreaterThan(-1);
    expect(importScriptsGuard).toBeLessThan(load);
    expect(fetchGuard).toBeLessThan(load);
  });
});
