// @vitest-environment jsdom
// SPEC-027 D4 (M1, M2, M3, M6, M12 and the eval-only load time): the results screen names the order in use, keeps the
// switch mounted when a filter hides every paper, and starts every new question in PubMed's order. It renders the
// screen's own OkResults component (the summary, filters, list and switch are all in it) with a fake scorer.
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { NO_FILTERS, type Filters } from "@/components/results/filters";
import { OkResults } from "@/components/results/results-screen";
import type { ArticleView } from "@/lib/graph";
import type { PairScorer } from "@/lib/rank/medcpt";
import { makeSharedLoader } from "@/lib/rank/shared-loader";

// A test can force the switch on without the eval flag, to check the eval-only parts (M6).
let shownOverride: boolean | null = null;
vi.mock("@/lib/config", async (importOriginal) => {
  const orig = await importOriginal<typeof import("@/lib/config")>();
  return { ...orig, medcptShown: () => shownOverride ?? orig.medcptShown() };
});

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

function papers(n: number): ArticleView[] {
  return Array.from({ length: n }, (_, i) => ({
    record: {
      pmid: String(3000 + i),
      title: `Synthetic paper ${3000 + i}`,
      titleSource: "article",
      abstract: [{ label: null, text: `Synthetic abstract ${3000 + i}.` }],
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

const reverse: PairScorer = async (_q, texts) => texts.map((_, i) => i);

let host: HTMLElement;
let root: Root;

const screen = (opts: { question?: string; articles?: ArticleView[]; filters?: Filters; loadScorer?: () => Promise<PairScorer> }) => {
  const articles = opts.articles ?? papers(3);
  return createElement(OkResults, {
    outcome: { status: "ok", search: { query: "q", count: 1234, translation: null }, articles, timings: [] } as never,
    terms: [],
    citationsPending: false,
    filters: opts.filters ?? NO_FILTERS,
    onFilters: () => undefined,
    busy: false,
    question: opts.question ?? "synthetic question",
    onRunQuery: () => undefined,
    quoted: [],
    onQuotes: () => undefined,
    ...(opts.loadScorer ? { loadScorer: opts.loadScorer } : {}),
  });
};
const show = (opts: Parameters<typeof screen>[0]) => act(async () => root.render(screen(opts)));
const summary = () => host.querySelector('[data-testid="summary"]')?.textContent ?? "";
const label = () => host.querySelector('[data-testid="rank-order"]') as HTMLElement | null;
// The MedCPT switch, picked by its label: SPEC-037's study-type checkboxes come before it in the page.
const toggle = () =>
  ([...host.querySelectorAll('input[type="checkbox"]')].find((i) => i.closest("label")?.textContent?.includes("Rank with MedCPT")) ??
    null) as HTMLInputElement | null;
const flip = () => act(async () => toggle()!.click());
const hasText = (s: string) => host.textContent?.includes(s) ?? false;
const firstPmids = () => [...host.textContent!.matchAll(/Synthetic paper (\d{4})/g)].map((m) => m[1]);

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
  shownOverride = null;
  setGpu(undefined);
});

describe("the summary names the order in use (M1)", () => {
  it("reads PubMed order when the switch is hidden", async () => {
    vi.stubEnv("NEXT_PUBLIC_TEST_MEDCPT", "");
    await show({});
    expect(summary()).toBe("PubMed order · 1,234 papers found · showing 1–3 of 3");
  });

  it("reads PubMed order before ranking, MedCPT order (top 50) after it, and PubMed order again when switched off", async () => {
    vi.stubEnv("NEXT_PUBLIC_TEST_MEDCPT", "1");
    await show({ loadScorer: async () => reverse });
    expect(summary()).toContain("PubMed order · 1,234 papers found");
    await flip();
    expect(summary()).toBe("MedCPT order (top 50) · 1,234 papers found · showing 1–3 of 3");
    await flip();
    expect(summary()).toContain("PubMed order · ");
  });

  it("reads PubMed order after a fallback", async () => {
    vi.stubEnv("NEXT_PUBLIC_TEST_MEDCPT", "1");
    await show({ loadScorer: async () => Promise.reject(new Error("model failed")) });
    await flip();
    expect(label()!.textContent).toContain("MedCPT didn't load");
    expect(summary()).toContain("PubMed order · ");
  });
});

describe("a filter that hides every paper (M2)", () => {
  it("keeps the switch on and the MedCPT order when the filter is cleared", async () => {
    vi.stubEnv("NEXT_PUBLIC_TEST_MEDCPT", "1");
    const load = vi.fn(async () => reverse);
    await show({ loadScorer: load });
    await flip();
    expect(firstPmids().slice(0, 3)).toEqual(["3002", "3001", "3000"]);
    await show({ loadScorer: load, filters: { ...NO_FILTERS, yearFrom: "2100" } });
    expect(hasText("No paper matches these filters.")).toBe(true);
    expect(toggle()).not.toBeNull();
    expect(toggle()!.checked).toBe(true);
    expect(label()!.textContent).toBe("Order: MedCPT (top 50)");
    await show({ loadScorer: load, filters: NO_FILTERS });
    expect(toggle()!.checked).toBe(true);
    expect(firstPmids().slice(0, 3)).toEqual(["3002", "3001", "3000"]);
    expect(load).toHaveBeenCalledTimes(1);
  });
});

describe("a new question (M3, M12)", () => {
  beforeEach(() => vi.stubEnv("NEXT_PUBLIC_TEST_MEDCPT", "1"));

  it("with the same PMIDs starts in PubMed's order with the switch off", async () => {
    const same = papers(3);
    await show({ question: "first question", articles: same, loadScorer: async () => reverse });
    await flip();
    expect(toggle()!.checked).toBe(true);
    await show({ question: "second question", articles: papers(3), loadScorer: async () => reverse });
    expect(toggle()!.checked).toBe(false);
    expect(label()!.textContent).toBe("Order: PubMed's");
    expect(firstPmids().slice(0, 3)).toEqual(["3000", "3001", "3002"]);
  });

  it("while scoring, drops the late result: the new list shows PubMed's order (M12)", async () => {
    let release!: (s: PairScorer) => void;
    const slow = new Promise<PairScorer>((resolve) => (release = resolve));
    await show({ question: "first question", loadScorer: () => slow });
    await flip(); // waiting for the model
    await show({ question: "second question", loadScorer: () => slow });
    await act(async () => release(reverse));
    expect(toggle()!.checked).toBe(false);
    expect(label()!.textContent).toBe("Order: PubMed's");
    expect(firstPmids().slice(0, 3)).toEqual(["3000", "3001", "3002"]);
  });

  it("while the model loads, reuses the pending load instead of starting another (Review Focus 3)", async () => {
    let release!: (s: PairScorer) => void;
    const pending = new Promise<PairScorer>((resolve) => (release = resolve));
    const start = vi.fn(() => pending);
    const shared = makeSharedLoader(start, null);
    await show({ question: "first question", loadScorer: shared });
    await flip();
    await show({ question: "second question", loadScorer: shared });
    await flip();
    expect(start).toHaveBeenCalledTimes(1);
    await act(async () => release(reverse));
    expect(label()!.textContent).toBe("Order: MedCPT (top 50)");
    expect(firstPmids().slice(0, 3)).toEqual(["3002", "3001", "3000"]);
  });
});

describe("eval-only attributes and hook (M6)", () => {
  const hook = () => (window as unknown as Record<string, unknown>)["__papergraphMedcptEval"];

  it("with the switch shown but no eval flag: no hook, no data-rank-ms, no data-load-ms", async () => {
    vi.stubEnv("NEXT_PUBLIC_TEST_MEDCPT", "");
    shownOverride = true;
    await show({ loadScorer: async () => reverse });
    expect(toggle()).not.toBeNull();
    await flip();
    expect(label()!.textContent).toBe("Order: MedCPT (top 50)");
    expect(label()!.hasAttribute("data-rank-ms")).toBe(false);
    expect(label()!.hasAttribute("data-load-ms")).toBe(false);
    expect(hook()).toBeUndefined();
  });

  it("the eval build sets data-load-ms on a MedCPT order, in whole milliseconds, and on no other order", async () => {
    vi.stubEnv("NEXT_PUBLIC_TEST_MEDCPT", "1");
    await show({ loadScorer: async () => reverse });
    expect(label()!.hasAttribute("data-load-ms")).toBe(false);
    await flip();
    expect(label()!.getAttribute("data-load-ms")).toMatch(/^\d+$/);
    expect(label()!.getAttribute("data-rank-ms")).toMatch(/^\d+$/);
    await flip();
    expect(label()!.hasAttribute("data-load-ms")).toBe(false);
  });

  it("the eval build's load time covers the wait for the model", async () => {
    vi.stubEnv("NEXT_PUBLIC_TEST_MEDCPT", "1");
    vi.useFakeTimers({ toFake: ["performance"] });
    try {
      const slowLoad = async () => {
        await act(async () => vi.advanceTimersByTime(250));
        return reverse;
      };
      await show({ loadScorer: slowLoad });
      await flip();
      expect(Number(label()!.getAttribute("data-load-ms"))).toBeGreaterThanOrEqual(250);
    } finally {
      vi.useRealTimers();
    }
  });
});
