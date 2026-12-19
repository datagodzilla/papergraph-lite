// @vitest-environment jsdom
// SPEC-030 D5 (S1, S2; AC8, AC9, AC10): results come in pages of 10, with a pager above the table and below the cards.
// It renders the screen's own OkResults component with synthetic papers, as tests/rank/results-order.test.ts does.
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { pageSlice } from "@/components/results/pager";
import { NO_FILTERS, type Filters } from "@/components/results/filters";
import { OkResults } from "@/components/results/results-screen";
import { usePageMetrics } from "@/components/results/use-page-metrics";
import type { Metric } from "@/lib/evidence/metrics";
import type { ArticleView } from "@/lib/graph";
import type { PairScorer } from "@/lib/rank/medcpt";

// The answer panel is replaced by a button that cites a sentence, and records how many papers it was given (AC9, AC10).
const panel = vi.hoisted(() => ({ articleCounts: [] as number[], citeId: "90000025:1" }));
vi.mock("@/components/answer/answer-panel", async () => {
  const { createElement: h } = await import("react");
  return {
    AnswerPanel: (props: { articles: unknown[]; onCitation?: (id: string) => void }) => {
      panel.articleCounts.push(props.articles.length);
      return h("button", { "data-testid": "cite", onClick: () => props.onCitation?.(panel.citeId) }, "cite");
    },
  };
});

// SPEC-031 D4, D10: the shared model is replaced by a recording fake, and the test sets whether it counts as loaded.
const shared = vi.hoisted(() => ({
  ready: false,
  /** The user message of every label request, in order. */
  requests: [] as string[],
  /** When set, each label request waits for it before replying (and ignores the abort signal). */
  gate: null as null | Promise<void>,
  /** When set, each label request throws. */
  fail: false,
  /** When set, a label request starts (onStart) and then waits until its signal aborts, as a stuck engine call would. */
  hang: false,
}));
vi.mock("@/lib/answer/shared-model", () => {
  const model = {
    async load() {},
    async generate(messages: { role: string; content: string }[], opts?: { signal?: AbortSignal; onStart?: () => void }) {
      if (shared.hang) {
        opts?.onStart?.();
        await new Promise<never>((_, reject) => opts?.signal?.addEventListener("abort", () => reject(new Error("aborted")), { once: true }));
      }
      const user = messages.find((m) => m.role === "user")?.content ?? "";
      shared.requests.push(user);
      if (shared.gate) await shared.gate;
      if (shared.fail) throw new Error("synthetic model failure");
      const ids = [...user.matchAll(/\[\[(c1): /g)].map((m) => m[1]);
      return JSON.stringify({ labels: ids.map((id) => ({ id, kind: "auc" })) });
    },
  };
  return { sharedModel: () => model, useModelReady: () => shared.ready };
});

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
// jsdom has no scrollIntoView; the reveal effect and the bottom pager call it.
const scrollIntoView = vi.fn();
Element.prototype.scrollIntoView = scrollIntoView;

function papers(n: number, citations: (i: number) => number | null = () => null): ArticleView[] {
  return Array.from({ length: n }, (_, i) => ({
    record: {
      pmid: String(90000001 + i),
      title: `Synthetic paper ${90000001 + i}`,
      titleSource: "article",
      abstract: [{ label: null, text: `Synthetic abstract ${i}.` }],
      mesh: [],
      keywords: [],
      articleTypes: [],
      journal: "Invented Journal",
      year: i < 30 ? 2024 : 2010,
      retracted: false,
    },
    rank: i + 1,
    sentences: [],
    top: [],
    criteria: [],
    metrics: [],
    studyType: { label: "Unclassified", source: null },
    citations: citations(i),
  })) as unknown as ArticleView[];
}

const reverse: PairScorer = async (_q, texts) => texts.map((_, i) => i);

let host: HTMLElement;
let root: Root;

const screen = (opts: { question?: string; articles?: ArticleView[]; filters?: Filters; onFilters?: (f: Filters) => void; loadScorer?: () => Promise<PairScorer>; query?: string; translation?: string | null }) =>
  createElement(OkResults, {
    outcome: { status: "ok", search: { query: opts.query ?? "q", count: 1234, translation: opts.translation ?? null }, articles: opts.articles ?? papers(64), timings: [] } as never,
    terms: [],
    citationsPending: false,
    filters: opts.filters ?? NO_FILTERS,
    onFilters: opts.onFilters ?? (() => undefined),
    busy: false,
    question: opts.question ?? "synthetic question",
    onRunQuery: () => undefined,
    quoted: [],
    onQuotes: () => undefined,
    ...(opts.loadScorer ? { loadScorer: opts.loadScorer } : {}),
  });
const show = (opts: Parameters<typeof screen>[0] = {}) => act(async () => root.render(screen(opts)));
const navs = () => [...host.querySelectorAll("nav")] as HTMLElement[];
const button = (nav: HTMLElement, name: string) => [...nav.querySelectorAll("button")].find((b) => b.textContent === name) as HTMLButtonElement;
const click = (b: HTMLElement) => act(async () => b.click());
const next = () => click(button(navs()[0]!, "Next ›"));
const cards = () => [...host.querySelectorAll('[data-testid="article-card"]')].map((c) => c.getAttribute("data-pmid"));
const rows = () => host.querySelectorAll('[data-testid="table-row"]');
const summary = () => host.querySelector('[data-testid="summary"]')!.textContent!;
// The MedCPT switch, picked by its label: SPEC-037's study-type checkboxes come before it in the page.
const rankToggle = () =>
  [...host.querySelectorAll('input[type="checkbox"]')].find((i) => i.closest("label")?.textContent?.includes("Rank with MedCPT")) as HTMLElement;

beforeEach(() => {
  panel.articleCounts = [];
  shared.ready = false;
  shared.requests = [];
  shared.gate = null;
  shared.fail = false;
  shared.hang = false;
  panel.citeId = "90000025:1";
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
});
afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
  vi.unstubAllEnvs();
  Object.defineProperty(navigator, "gpu", { value: undefined, configurable: true });
});

describe("pageSlice", () => {
  const items = (n: number) => Array.from({ length: n }, (_, i) => i + 1);
  it("cuts 64 items into 7 pages of 10", () => {
    const p1 = pageSlice(items(64), 1, 10);
    expect(p1.items).toHaveLength(10);
    expect(p1).toMatchObject({ page: 1, pages: 7, from: 1, to: 10 });
    const p7 = pageSlice(items(64), 7, 10);
    expect(p7.items).toEqual([61, 62, 63, 64]);
    expect(p7).toMatchObject({ page: 7, pages: 7, from: 61, to: 64 });
  });
  it("clamps a page past the end and a page below 1", () => {
    expect(pageSlice(items(64), 9, 10).page).toBe(7);
    expect(pageSlice(items(64), 0, 10).page).toBe(1);
  });
  it("10 items are one page and 11 are two", () => {
    expect(pageSlice(items(10), 1, 10).pages).toBe(1);
    expect(pageSlice(items(11), 1, 10).pages).toBe(2);
  });
  it("no items give one empty page", () => {
    expect(pageSlice([], 1, 10)).toEqual({ items: [], page: 1, pages: 1, from: 0, to: 0 });
  });
});

describe("pages of 10 (AC8)", () => {
  it("shows 10 cards and 10 table rows with a pager top and bottom", async () => {
    await show();
    expect(cards()).toHaveLength(10);
    expect(rows()).toHaveLength(10);
    expect(navs()).toHaveLength(2);
    expect(navs()[0]!.getAttribute("aria-label")).toBe("Result pages, top");
    expect(navs()[1]!.getAttribute("aria-label")).toBe("Result pages, bottom");
    for (const n of navs()) {
      expect(n.textContent).toContain("Showing 1–10 of 64");
      expect(n.textContent).toContain("Page 1 of 7");
      expect(button(n, "‹ Previous").disabled).toBe(true);
    }
    expect(summary()).toBe("PubMed order · 1,234 papers found · showing 1–10 of 64");
    await next();
    expect(cards()[0]).toBe("90000011");
    expect(cards()[9]).toBe("90000020");
    expect(summary()).toContain("showing 11–20 of 64");
    // the bottom pager works too, and Previous goes back
    await click(button(navs()[1]!, "‹ Previous"));
    expect(cards()[0]).toBe("90000001");
  });

  it("disables Next on the last page, which holds the last 4 papers", async () => {
    await show();
    for (let i = 0; i < 6; i++) await next();
    expect(navs()[0]!.textContent).toContain("Page 7 of 7");
    expect(navs()[0]!.textContent).toContain("Showing 61–64 of 64");
    expect(cards()).toHaveLength(4);
    expect(button(navs()[0]!, "Next ›").disabled).toBe(true);
    expect(button(navs()[1]!, "Next ›").disabled).toBe(true);
  });

  it("returns to page 1 on a filter change, an order change and a new search (S2)", async () => {
    vi.stubEnv("NEXT_PUBLIC_TEST_MEDCPT", "1");
    Object.defineProperty(navigator, "gpu", { value: { requestAdapter: async () => ({ features: { has: () => true } }) }, configurable: true });
    const load = async () => reverse;
    await show({ loadScorer: load });
    await next();
    await next();
    expect(navs()[0]!.textContent).toContain("Page 3 of 7");
    // a filter change: 30 of the 64 papers are from 2024
    await show({ loadScorer: load, filters: { ...NO_FILTERS, yearFrom: "2020" } });
    expect(navs()[0]!.textContent).toContain("Page 1 of 3");
    await show({ loadScorer: load });
    await next();
    expect(navs()[0]!.textContent).toContain("Page 2 of 7");
    // an order change
    await click(rankToggle());
    expect(navs()[0]!.textContent).toContain("Page 1 of 7");
    await next();
    // a new search
    await show({ question: "another question", articles: papers(64), loadScorer: load });
    expect(navs()[0]!.textContent).toContain("Page 1 of 7");
  });

  it("returns to page 1 when MedCPT is turned off again (S2)", async () => {
    vi.stubEnv("NEXT_PUBLIC_TEST_MEDCPT", "1");
    Object.defineProperty(navigator, "gpu", { value: { requestAdapter: async () => ({ features: { has: () => true } }) }, configurable: true });
    await show({ loadScorer: async () => reverse });
    await next();
    await next();
    expect(navs()[0]!.textContent).toContain("Page 3 of 7");
    const box = rankToggle();
    await click(box);
    expect(navs()[0]!.textContent).toContain("Page 1 of 7");
    await click(box);
    expect(navs()[0]!.textContent).toContain("Page 1 of 7");
    expect(navs()[0]!.textContent).toContain("Showing 1–10 of 64");
  });

  it("keeps the page when citation counts arrive (S2)", async () => {
    await show();
    await next();
    await next();
    expect(navs()[0]!.textContent).toContain("Page 3 of 7");
    await show({ articles: papers(64, (i) => i * 2) });
    expect(navs()[0]!.textContent).toContain("Page 3 of 7");
    expect(cards()[0]).toBe("90000021");
  });

  it("shows no pager for 10 results, or for none after filters", async () => {
    await show({ articles: papers(10) });
    expect(navs()).toHaveLength(0);
    expect(cards()).toHaveLength(10);
    expect(summary()).toContain("showing 1–10 of 10");
    await show({ articles: papers(64), filters: { ...NO_FILTERS, yearFrom: "2100" } });
    expect(navs()).toHaveLength(0);
    expect(host.textContent).toContain("No paper matches these filters.");
  });
});

describe("deferred minors (T-053)", () => {
  it("the pager shows a ring while focus stays where the screen moved it, not only on keyboard focus (S30-F1, WCAG 2.4.7)", async () => {
    // Focus moved by script after a mouse click doesn't match :focus-visible. The ring keys on data-moved, which the
    // screen sets when it moves focus and clears on blur, so a mouse click on the pager's text draws no ring (review 2a).
    await show();
    const top = navs()[0]!;
    expect(top.hasAttribute("data-moved")).toBe(false);
    expect(top.className).toMatch(/(^|\s)data-moved:ring-3(\s|$)/);
    expect(top.className).toMatch(/(^|\s)data-moved:ring-ring\/50(\s|$)/);
    expect(top.className).not.toMatch(/(^|\s)focus:ring/);
    await click(button(navs()[1]!, "Next ›"));
    expect(document.activeElement).toBe(navs()[0]);
    expect(navs()[0]!.hasAttribute("data-moved")).toBe(true);
    await act(async () => button(navs()[0]!, "Next ›").focus());
    expect(navs()[0]!.hasAttribute("data-moved")).toBe(false);
  });

  it("only the top pager can take focus, so clicking the bottom pager's text focuses nothing (review 2a)", async () => {
    await show();
    expect(navs()[0]!.getAttribute("tabindex")).toBe("-1");
    expect(navs()[1]!.hasAttribute("tabindex")).toBe(false);
  });

  it("the summary says none are shown when filters leave no paper, not 0–0 of 0 (S30-T4b)", async () => {
    await show({ articles: papers(64), filters: { ...NO_FILTERS, yearFrom: "2100" } });
    expect(summary()).toBe("PubMed order · 1,234 papers found · none shown");
    expect(host.textContent).toContain("No paper matches these filters.");
  });
});

describe("the answer and the pages", () => {
  beforeEach(() => vi.stubEnv("NEXT_PUBLIC_TEST_SHOW_ANSWER", "1"));

  it("a quote link opens the page holding its paper, clearing filters (AC9)", async () => {
    // A stateful parent, as ResultsScreen is: the citation clears the filters through onFilters.
    let filters: Filters = { ...NO_FILTERS, yearFrom: "2000" };
    const rerender = () => act(async () => root.render(screen({ filters, onFilters: (f) => { filters = f; void rerender(); } })));
    await rerender();
    expect(cards()[0]).toBe("90000001");
    await click(host.querySelector('[data-testid="cite"]') as HTMLElement);
    expect(filters).toEqual(NO_FILTERS);
    expect(navs()[0]!.textContent).toContain("Page 3 of 7");
    expect(cards()).toContain("90000025");
    expect((host.querySelector("#f-from") as HTMLInputElement).value).toBe("");
  });

  it("a quote whose paper a filter hides opens that paper's page, with the filters cleared (AC9, review M4)", async () => {
    // Papers 31 to 64 are from 2010, so "From year" 2020 hides 90000035 (the 5th paper of page 4 of the full list).
    panel.citeId = "90000035:1";
    let filters: Filters = { ...NO_FILTERS, yearFrom: "2020" };
    const rerender = () => act(async () => root.render(screen({ filters, onFilters: (f) => { filters = f; void rerender(); } })));
    await rerender();
    expect(navs()[0]!.textContent).toContain("Page 1 of 3");
    expect(host.textContent).not.toContain("Synthetic paper 90000035");
    await click(host.querySelector('[data-testid="cite"]') as HTMLElement);
    expect(filters).toEqual(NO_FILTERS);
    expect(navs()[0]!.textContent).toContain("Page 4 of 7");
    expect(cards()).toContain("90000035");
  });

  it("the answer reads every result, whatever page is open (AC10)", async () => {
    await show();
    await next();
    expect(navs()[0]!.textContent).toContain("Page 2 of 7");
    expect(panel.articleCounts.length).toBeGreaterThan(0);
    expect(new Set(panel.articleCounts)).toEqual(new Set([64]));
  });
});

describe("the pager's accessible names (review M5)", () => {
  // The visible text of a node, leaving out anything aria-hidden, as the accessible name does.
  const nameOf = (node: Node): string =>
    [...node.childNodes]
      .map((c) => (c.nodeType === 3 ? c.textContent : c instanceof Element && c.getAttribute("aria-hidden") === "true" ? "" : nameOf(c)))
      .join("")
      .trim();

  it("names the buttons Previous and Next, and keeps the visible text with its arrows", async () => {
    await show();
    for (const n of navs()) {
      expect(nameOf(button(n, "‹ Previous"))).toBe("Previous");
      expect(nameOf(button(n, "Next ›"))).toBe("Next");
    }
  });
});

describe("paging from the bottom pager (review I2)", () => {
  const stubMotion = (reduce: boolean) => {
    window.matchMedia = ((q: string) => ({ matches: reduce && q.includes("prefers-reduced-motion"), media: q })) as typeof window.matchMedia;
  };
  beforeEach(() => {
    scrollIntoView.mockClear();
    stubMotion(false);
  });

  it("scrolls the top pager into view at its start and moves focus there", async () => {
    await show();
    scrollIntoView.mockClear();
    await click(button(navs()[1]!, "Next ›"));
    expect(navs()[0]!.textContent).toContain("Page 2 of 7");
    expect(scrollIntoView).toHaveBeenCalledTimes(1);
    expect(scrollIntoView.mock.contexts[0]).toBe(navs()[0]);
    expect(scrollIntoView).toHaveBeenCalledWith({ block: "start", behavior: "smooth" });
    expect(document.activeElement).toBe(navs()[0]);
    expect(navs()[0]!.getAttribute("tabindex")).toBe("-1");
  });

  it("jumps instead of gliding under reduced motion", async () => {
    stubMotion(true);
    await show();
    scrollIntoView.mockClear();
    await click(button(navs()[1]!, "Next ›"));
    expect(scrollIntoView).toHaveBeenCalledWith({ block: "start", behavior: "auto" });
  });

  it("moves focus off a Next that has just become disabled on the last page", async () => {
    await show();
    for (let i = 0; i < 5; i++) await next();
    const bottomNext = button(navs()[1]!, "Next ›");
    bottomNext.focus();
    await click(bottomNext);
    expect(navs()[0]!.textContent).toContain("Page 7 of 7");
    expect(button(navs()[1]!, "Next ›").disabled).toBe(true);
    expect(document.activeElement).toBe(navs()[0]);
  });

  it("also does it for the bottom Previous", async () => {
    await show();
    await next();
    scrollIntoView.mockClear();
    await click(button(navs()[1]!, "‹ Previous"));
    expect(navs()[0]!.textContent).toContain("Page 1 of 7");
    expect(scrollIntoView.mock.contexts[0]).toBe(navs()[0]);
    expect(document.activeElement).toBe(navs()[0]);
  });

  it("leaves the top pager as it was: no scroll, no focus move", async () => {
    await show();
    scrollIntoView.mockClear();
    const nextTop = button(navs()[0]!, "Next ›");
    nextTop.focus();
    await click(nextTop);
    expect(navs()[0]!.textContent).toContain("Page 2 of 7");
    expect(scrollIntoView).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(nextTop);
  });
});

// SPEC-031 D4, D10 (Task 5; AC4, AC5): metrics come from the model's labels, for the visible page only, once the
// model is loaded and the labelling budget is set. Every text below is invented.
describe("model-labelled metrics on the visible page", () => {
  const TIMEOUT = "NEXT_PUBLIC_TEST_METRIC_LABEL_TIMEOUT_S";
  /** Papers whose one sentence holds one number, so each gets one label request and one AUC chip. */
  function labelled(n: number, value = "0.81"): ArticleView[] {
    return papers(n).map((a) => ({
      ...a,
      sentences: [{ id: `${a.record.pmid}:1`, pmid: a.record.pmid, section: null, text: `AUC was ${value} in synthetic cohort P${a.record.pmid}.` }],
    }));
  }
  // The prompt carries no sentence ID (prompt change 1), so each sentence names its paper as "P<pmid>": a number glued
  // to a letter is never a candidate, so the sentence still holds one number.
  const pmidsIn = (request: string) => [...request.matchAll(/synthetic cohort P(\d{8})\./g)].map((m) => m[1]);
  const settle = () => act(async () => new Promise((r) => setTimeout(r, 20)));
  const GPU = { requestAdapter: async () => ({ features: { has: () => true } }) };
  const setGpu = (value: unknown) => Object.defineProperty(navigator, "gpu", { value, configurable: true });
  // These tests run in a browser that has WebGPU unless one says otherwise; the outer afterEach removes it again.
  beforeEach(() => setGpu(GPU));

  it("labels only the papers on the visible page", async () => {
    vi.stubEnv(TIMEOUT, "120");
    shared.ready = true;
    const articles = labelled(25);
    await show({ articles });
    await next();
    await settle();
    expect(cards()).toHaveLength(10);
    // Page 1 was labelled while it was shown; once page 2 is shown, only its papers are sent.
    const afterMove = shared.requests.map(pmidsIn).flat().filter((p) => Number(p) > 90000010);
    expect([...new Set(afterMove)].sort()).toEqual(Array.from({ length: 10 }, (_, i) => String(90000011 + i)));
    expect(shared.requests.map(pmidsIn).flat().some((p) => Number(p) > 90000020)).toBe(false);
    // One call per paper, each holding one paper.
    expect(shared.requests.every((r) => pmidsIn(r).length === 1)).toBe(true);
  });

  it("starts on page 2 with no call for page 1 papers when the model becomes ready there", async () => {
    vi.stubEnv(TIMEOUT, "120");
    const articles = labelled(25);
    await show({ articles });
    await next();
    shared.ready = true;
    await show({ articles });
    await settle();
    const sent = shared.requests.map(pmidsIn).flat();
    expect(sent).toHaveLength(10);
    expect(sent).toEqual(Array.from({ length: 10 }, (_, i) => String(90000011 + i)));
    expect(host.textContent).toContain("AUC 0.81");
  });

  it("shows no metrics until the model is ready, or while METRIC_LABEL_TIMEOUT_S is null", async () => {
    const articles = labelled(12);
    // Timeout unset (the public default): no call and no chips, even with the model ready.
    shared.ready = true;
    await show({ articles });
    await settle();
    expect(shared.requests).toHaveLength(0);
    expect(host.textContent).not.toContain("AUC 0.81");
    // Timeout set but the model not loaded: still nothing.
    vi.stubEnv(TIMEOUT, "120");
    shared.ready = false;
    await show({ articles });
    await settle();
    expect(shared.requests).toHaveLength(0);
    expect(host.textContent).not.toContain("AUC 0.81");
    // Both set: the visible page is labelled.
    shared.ready = true;
    await show({ articles });
    await settle();
    expect(shared.requests).toHaveLength(10);
    expect(host.textContent).toContain("AUC 0.81");
  });

  it("drops a result for a page that is no longer shown", async () => {
    let release!: () => void;
    shared.gate = new Promise<void>((r) => (release = r));
    shared.ready = true;
    const page1 = labelled(2);
    const page2 = labelled(2).map((a, i) => ({ ...a, record: { ...a.record, pmid: String(90000101 + i) }, sentences: [{ ...a.sentences[0]!, id: `${90000101 + i}:1`, pmid: String(90000101 + i), text: a.sentences[0]!.text.replace(a.record.pmid, String(90000101 + i)) }] }));
    const seen: Map<string, Metric[]>[] = [];
    function Probe({ list }: { list: ArticleView[] }) {
      seen.push(usePageMetrics(list, { ready: true, timeoutS: 120, show: true }).byPmid);
      return null;
    }
    await act(async () => root.render(createElement(Probe, { list: page1 })));
    await act(async () => new Promise((r) => setTimeout(r, 5)));
    expect(shared.requests).toHaveLength(1); // page 1's first paper is waiting on the gate
    await act(async () => root.render(createElement(Probe, { list: page2 })));
    expect(seen.at(-1)!.size).toBe(0);
    release(); // page 1's slow labelling now resolves, after the move
    await settle();
    const everyPmid = new Set(seen.flatMap((m) => [...m.keys()]));
    expect([...everyPmid].every((p) => p.startsWith("900001"))).toBe(true); // only page 2 papers, never page 1
    expect(seen.at(-1)!.has("90000101")).toBe(true);
    // The old run stopped after its in-flight paper: page 1's second paper was never sent.
    expect(shared.requests.flatMap(pmidsIn).filter((p) => p === "90000002")).toEqual([]);
  });
  // T7W: a card says what is happening to its metrics (DECISION-METRICS-WAITING-TEXT-20261214).
  const cardTexts = () => [...host.querySelectorAll('[data-testid="article-card"]')].map((c) => c.querySelector('section[aria-label="Metrics"]')?.textContent ?? "");

  it("before the model is ready, a card reads 'Load the model to see metrics'", async () => {
    vi.stubEnv(TIMEOUT, "120");
    shared.ready = false;
    await show({ articles: labelled(3) });
    await settle();
    expect(cardTexts().every((t) => t.includes("Load the model to see metrics"))).toBe(true);
    expect(host.textContent).not.toContain("Not stated in the abstract");
    expect(host.textContent).not.toContain("Reading the numbers…");
  });

  it("without WebGPU, a card says so and the model is never called", async () => {
    vi.stubEnv(TIMEOUT, "120");
    setGpu(undefined);
    for (const ready of [false, true]) {
      shared.ready = ready;
      await show({ articles: labelled(3) });
      await settle();
      expect(cardTexts().every((t) => t.includes("Metrics need a browser with WebGPU"))).toBe(true);
      expect(host.textContent).not.toContain("Load the model to see metrics");
      // Without WebGPU the model never becomes ready, so the hook makes no call. (ready: true is only for precedence.)
      if (!ready) expect(shared.requests).toHaveLength(0);
    }
    const cells = [...host.querySelectorAll('[data-testid="table-row"]')].map((r) => [...r.querySelectorAll("td")].map((c) => c.textContent));
    expect(cells[0]!.filter((c) => c === "Metrics need a browser with WebGPU")).toHaveLength(2);
  });

  it("with WebGPU and the model not ready, a card still says to load the model", async () => {
    vi.stubEnv(TIMEOUT, "120");
    setGpu(GPU);
    shared.ready = false;
    await show({ articles: labelled(1) });
    expect(cardTexts()[0]).toContain("Load the model to see metrics");
  });

  it("with the model ready, a paper not yet labelled reads 'Reading the numbers…'", async () => {
    vi.stubEnv(TIMEOUT, "120");
    let release!: () => void;
    shared.gate = new Promise<void>((r) => (release = r));
    shared.ready = true;
    await show({ articles: labelled(3) });
    await act(async () => new Promise((r) => setTimeout(r, 5)));
    expect(cardTexts().every((t) => t.includes("Reading the numbers…"))).toBe(true);
    expect(host.textContent).not.toContain("Not stated in the abstract");
    release();
    await settle();
    expect(cardTexts().some((t) => t.includes("Reading the numbers…"))).toBe(false);
  });

  it("a paper whose call fails reads \"Couldn't read the numbers\"", async () => {
    vi.stubEnv(TIMEOUT, "120");
    shared.fail = true;
    shared.ready = true;
    await show({ articles: labelled(2) });
    await settle();
    expect(cardTexts().slice(0, 2).every((t) => t.includes("Couldn't read the numbers"))).toBe(true);
    expect(host.textContent).not.toContain("Not stated in the abstract");
  });

  it("a paper whose call times out reads \"Couldn't read the numbers\"", async () => {
    vi.stubEnv(TIMEOUT, "0.02");
    shared.hang = true; // starts, then never replies until the time limit aborts it
    shared.ready = true;
    await show({ articles: labelled(1) });
    await act(async () => new Promise((r) => setTimeout(r, 100)));
    expect(cardTexts()[0]).toContain("Couldn't read the numbers");
  });

  it("a labelled paper with no metrics reads 'Not stated in the abstract'; one with metrics shows them", async () => {
    vi.stubEnv(TIMEOUT, "120");
    shared.ready = true;
    const withNumber = labelled(1)[0]!;
    const without = papers(2)[1]!; // no sentences: nothing to label, so the outcome is no_candidates
    await show({ articles: [withNumber, without] });
    await settle();
    const texts = cardTexts();
    expect(texts[0]).toContain("AUC 0.81");
    expect(texts[0]).not.toContain("Not stated in the abstract");
    expect(texts[1]).toContain("Not stated in the abstract");
    // The table's two cells fall back separately.
    const cells = [...host.querySelectorAll('[data-testid="table-row"]')].map((r) => [...r.querySelectorAll("td")].map((c) => c.textContent));
    expect(cells[1]).toContain("Not stated in the abstract");
  });

  it("the hook returns waiting, labelled and failed states, and empty maps when it is off", async () => {
    vi.stubEnv(TIMEOUT, "120");
    let release!: () => void;
    shared.gate = new Promise<void>((r) => (release = r));
    shared.ready = true;
    const list = [...labelled(1), papers(2)[1]!];
    const seen: { byPmid: Map<string, Metric[]>; state: Map<string, string> }[] = [];
    function Probe({ on }: { on: boolean }) {
      seen.push(usePageMetrics(list, { ready: true, timeoutS: 120, show: on }));
      return null;
    }
    await act(async () => root.render(createElement(Probe, { on: false })));
    expect(seen.at(-1)!.state.size).toBe(0);
    expect(seen.at(-1)!.byPmid.size).toBe(0);
    await act(async () => root.render(createElement(Probe, { on: true })));
    await act(async () => new Promise((r) => setTimeout(r, 5)));
    expect([...seen.at(-1)!.state.values()]).toEqual(["waiting", "waiting"]);
    release();
    await settle();
    expect([...seen.at(-1)!.state.entries()]).toEqual([["90000001", "labelled"], ["90000002", "labelled"]]);
    expect([...seen.at(-1)!.byPmid.keys()]).toEqual(["90000001"]);
  });
});

// Max asked on 2026-12-17 for the PubMed query block to start collapsed, so visitors see the answer and papers first.
describe("the PubMed query starts collapsed", () => {
  const block = () => host.querySelector('details[data-testid="pubmed-query"]') as HTMLDetailsElement | null;

  it("puts the query editor and PubMed's reading of the query inside a closed disclosure", async () => {
    await show({ query: "lace index readmission", translation: '"lace"[All Fields] AND "readmission"[All Fields]' });
    const details = block();
    expect(details).not.toBeNull();
    expect(details!.open).toBe(false);
    expect(details!.querySelector("summary")!.textContent).toBe("The PubMed query");
    const input = details!.querySelector<HTMLInputElement>("#sent-query");
    expect(input?.value).toBe("lace index readmission");
    expect(details!.textContent).toContain("Search with this query");
    expect(details!.textContent).toContain('PubMed read the query as: "lace"[All Fields] AND "readmission"[All Fields]');
    // Nothing about the query sits outside the disclosure.
    const outside = host.textContent!.replace(details!.textContent!, "");
    expect(outside).not.toContain("PubMed read the query as");
    expect(outside).not.toContain("Search with this query");
  });

  it("still holds the editor when PubMed gives no reading of the query", async () => {
    await show({ translation: null });
    expect(block()!.open).toBe(false);
    expect(block()!.querySelector("#sent-query")).not.toBeNull();
    expect(block()!.textContent).not.toContain("PubMed read the query as");
  });

  it("stays open across a new search once the visitor opens it", async () => {
    await show({ query: "first query" });
    block()!.open = true;
    await show({ query: "edited query" });
    expect(block()!.open).toBe(true);
    expect(block()!.querySelector<HTMLInputElement>("#sent-query")!.value).toBe("edited query");
  });
});

describe("SPEC-037: narrow-down filters on the screen (AC8, D11)", () => {
  // Papers 1 to 30 are Reviews from 2024 (paper 2 retracted); papers 31 to 64 are Cohort studies from 2010.
  const mixed = () =>
    papers(64).map((a, i) => ({
      ...a,
      record: { ...a.record, retracted: i === 1 },
      studyType: { label: i < 30 ? "Review" : "Cohort study", source: null },
    })) as ArticleView[];
  const stateful = async (start: Filters) => {
    const state = { filters: start };
    const rerender = (): Promise<void> =>
      act(async () => root.render(screen({ articles: mixed(), filters: state.filters, onFilters: (f) => { state.filters = f; void rerender(); } })));
    await rerender();
    return state;
  };
  const box = (type: string) => host.querySelector(`input[data-type="${type}"]`) as HTMLInputElement;

  it("ticking types narrows the cards; ticking a second widens to either; unticking all shows every paper", async () => {
    const state = await stateful(NO_FILTERS);
    await click(box("Cohort study"));
    expect(state.filters.studyTypes).toEqual(["Cohort study"]);
    expect(cards()[0]).toBe("90000031");
    expect(summary()).toContain("34");
    await click(box("Review"));
    expect(state.filters.studyTypes).toEqual(["Cohort study", "Review"]);
    expect(cards()[0]).toBe("90000001");
    await click(box("Cohort study"));
    await click(box("Review"));
    expect(state.filters.studyTypes).toEqual([]);
    expect(navs()[0]!.textContent).toContain("Page 1 of 7");
  });

  it("hide retracted drops the retracted paper", async () => {
    const state = await stateful(NO_FILTERS);
    expect(cards()).toContain("90000002");
    await click(host.querySelector("#f-retracted") as HTMLInputElement);
    expect(state.filters.hideRetracted).toBe(true);
    expect(cards()).not.toContain("90000002");
  });

  it("Clear filters resets types, hide retracted and years", async () => {
    const state = await stateful({ studyTypes: ["Cohort study"], yearFrom: "2000", yearTo: "", hideRetracted: true });
    const clear = [...host.querySelectorAll("button")].find((b) => b.textContent === "Clear filters") as HTMLButtonElement;
    await click(clear);
    expect(state.filters).toEqual(NO_FILTERS);
    expect(box("Cohort study").checked).toBe(false);
  });

  it("a quote link clears the new filters too", async () => {
    beforeEachShowAnswer();
    panel.citeId = "90000002:1";
    const state = await stateful({ studyTypes: ["Cohort study"], yearFrom: "", yearTo: "", hideRetracted: true });
    expect(cards()).not.toContain("90000002");
    await click(host.querySelector('[data-testid="cite"]') as HTMLElement);
    expect(state.filters).toEqual(NO_FILTERS);
    expect(cards()).toContain("90000002");
  });
});

function beforeEachShowAnswer() {
  vi.stubEnv("NEXT_PUBLIC_TEST_SHOW_ANSWER", "1");
}
