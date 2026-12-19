// @vitest-environment jsdom
// Task 5 (T-022): the answer panel, SPEC-001 R12 R14 R15 R20, SPEC-014 AC3, SPEC-016 AC1.
// runAnswer is replaced by a controllable stub: these tests check what the panel shows for each outcome.
import { createElement, act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { AnswerPanel } from "@/components/answer/answer-panel";
import { ArticleCard } from "@/components/results/article-card";
import { PrivacyNotice } from "@/components/privacy-notice";
import { createFakeModel } from "@/lib/answer/model";
import { ANSWER_MODEL_DOWNLOAD_MB } from "@/lib/config";
import { list as savedRuns, STORAGE_KEY } from "@/lib/diagnostics";
import type { AnswerOutcome, ArticleView } from "@/lib/graph";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const webLlm = vi.hoisted(() => ({ created: 0 }));
vi.mock("@/lib/answer/model", async (orig) => {
  const real = await orig<typeof import("@/lib/answer/model")>();
  return {
    ...real,
    createWebLlmModel: () => {
      webLlm.created += 1;
      return real.createFakeModel([]);
    },
  };
});

// SPEC-030 D1: lets a test turn answer metrics off while the answer itself stays shown.
const metricsSwitch = vi.hoisted(() => ({ off: false }));
vi.mock("@/lib/config", async (orig) => {
  const real = await orig<typeof import("@/lib/config")>();
  return { ...real, answerMetricsShown: () => !metricsSwitch.off && real.answerMetricsShown() };
});

const h = vi.hoisted(() => ({
  runAnswer: null as null | ((input: unknown, deps: { onProgress?: (f: number) => void }, signal?: AbortSignal) => Promise<unknown>),
  calls: [] as { question: string; signal?: AbortSignal }[],
}));
vi.mock("@/lib/graph", async (orig) => {
  const real = await orig<typeof import("@/lib/graph")>();
  return {
    ...real,
    runAnswer: (input: { question: string }, deps: { onProgress?: (f: number) => void }, signal?: AbortSignal) => {
      h.calls.push({ question: input.question, signal });
      return h.runAnswer!(input, deps, signal);
    },
  };
});

const LABEL = "Sentences picked by a small AI model and quoted word for word from the abstracts. No person has reviewed the choice.";
const LEAD = "Sentences from the abstracts that the model picked for your question:";
const S1 = { id: "90:1", pmid: "90", section: null, text: "Asthma readmission was studied in 1200 patients." };
const S2 = { id: "90:2", pmid: "90", section: null, text: "Secret claim sentence two." };
const timings: AnswerOutcome["timings"] = [];

function article(): ArticleView {
  return {
    record: {
      pmid: "90",
      title: "Synthetic asthma paper",
      abstract: [{ label: null, text: `${S1.text} ${S2.text}` }],
      mesh: [],
      keywords: [],
      articleTypes: [],
      journal: "Synthetic Journal",
      year: 2021,
      retracted: false,
      titleSource: "article",
    },
    rank: 1,
    sentences: [S1, S2],
    top: [S1, S2],
    criteria: [],
    metrics: [],
    studyType: { label: "Unclassified", source: null },
    citations: null,
  } as unknown as ArticleView;
}

let host: HTMLElement;
let root: Root;
const model = createFakeModel([]);
const render = (props: { question?: string; articles?: ArticleView[] } = {}) =>
  act(async () => {
    root.render(
      createElement(AnswerPanel, {
        question: props.question ?? "asthma readmission",
        articles: props.articles ?? [article()],
        createModel: () => model,
      }),
    );
  });
const button = () => host.querySelector("button") as HTMLButtonElement;
const click = () => act(async () => button().click());
const settle = () => act(async () => {});

beforeEach(() => {
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
  h.calls.length = 0;
  h.runAnswer = async () => ({ status: "not_enough_evidence", timings });
  vi.stubGlobal("navigator", { gpu: {} });
  localStorage.clear();
});
afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
  vi.unstubAllGlobals();
});

describe("AnswerPanel: before the click (R12)", () => {
  it("the button gives the download size and says Built with Llama; nothing runs", async () => {
    await render();
    expect(button().textContent).toBe(`Write a short answer (downloads about ${ANSWER_MODEL_DOWNLOAD_MB} MB)`);
    expect(button().textContent).toContain("1800 MB");
    expect(button().disabled).toBe(false);
    expect(host.textContent).toContain("Built with Llama");
    expect(h.calls).toHaveLength(0);
  });

  it("the answer button can wrap its long label, so it cannot push the page sideways at 375 px", async () => {
    await render();
    const cls = button().className.split(/\s+/);
    expect(cls).toContain("whitespace-normal");
    expect(cls).not.toContain("whitespace-nowrap");
    expect(cls).toContain("h-auto");
  });

  it("does not create the model until the click", async () => {
    const createModel = vi.fn(() => model);
    await act(async () => root.render(createElement(AnswerPanel, { question: "q", articles: [article()], createModel })));
    expect(createModel).not.toHaveBeenCalled();
    await click();
    expect(createModel).toHaveBeenCalledTimes(1);
  });

  it("without WebGPU the button is disabled and says so", async () => {
    vi.stubGlobal("navigator", {});
    await render();
    expect(button().disabled).toBe(true);
    expect(host.textContent).toContain("WebGPU");
    expect(h.calls).toHaveLength(0);
  });
});

describe("AnswerPanel: outcomes (R14, R15, SPEC-016 AC1)", () => {
  // SPEC-023 D8 (AC7): a lead line, then each quote in quotation marks with its paper's title and its link.
  it("an answer shows the exact label, the lead line, each quote with its paper title, and a link to #s-<sentence id>", async () => {
    h.runAnswer = async () => ({
      status: "answered",
      timings,
      claims: [
        { text: S1.text, citations: [S1] },
        { text: S2.text, citations: [S2] },
      ],
    });
    await render();
    await click();
    expect(host.textContent).toContain(LABEL);
    expect(host.textContent).toContain(LEAD);
    const items = [...host.querySelectorAll('[data-testid="answer"] li')].map((li) => li.textContent ?? "");
    expect(items).toHaveLength(2);
    expect(items[0]).toContain(`\u201c${S1.text}\u201d`);
    expect(items[0]).toContain("Synthetic asthma paper");
    expect(items[1]).toContain(`\u201c${S2.text}\u201d`);
    const hrefs = [...host.querySelectorAll("a")].map((a) => a.getAttribute("href"));
    expect(hrefs).toEqual(["#s-90:1", "#s-90:2"]);
  });

  it("tells the page which sentences were quoted, and clears them when there is no answer", async () => {
    const onQuotes = vi.fn();
    h.runAnswer = async () => ({ status: "answered", timings, claims: [{ text: S2.text, citations: [S2] }] });
    await act(async () =>
      root.render(createElement(AnswerPanel, { question: "q", articles: [article()], createModel: () => model, onQuotes })),
    );
    await click();
    expect(onQuotes).toHaveBeenLastCalledWith([S2]);
    h.runAnswer = async () => ({ status: "not_enough_evidence", timings });
    await click();
    expect(onQuotes).toHaveBeenLastCalledWith([]);
  });

  it("a citation whose sentence is not on the page asks the page to reveal it (a filtered-out card)", async () => {
    const onCitation = vi.fn();
    h.runAnswer = async () => ({ status: "answered", timings, claims: [{ text: S2.text, citations: [S2] }] });
    await act(async () =>
      root.render(createElement(AnswerPanel, { question: "q", articles: [article()], createModel: () => model, onCitation })),
    );
    await click();
    const link = host.querySelector('a[href="#s-90:2"]') as HTMLAnchorElement;
    await act(async () => link.click());
    expect(onCitation).toHaveBeenCalledWith("90:2");
    const target = document.createElement("li");
    target.id = "s-90:2";
    document.body.appendChild(target);
    onCitation.mockClear();
    await act(async () => link.click());
    expect(onCitation).not.toHaveBeenCalled();
    target.remove();
  });

  it("a quote whose paper is not in the results shows no title, and nothing breaks", async () => {
    const stray = { id: "77:1", pmid: "77", section: null, text: "A sentence from elsewhere." };
    h.runAnswer = async () => ({ status: "answered", timings, claims: [{ text: stray.text, citations: [stray] }] });
    await render();
    await click();
    expect(host.textContent).toContain(`\u201c${stray.text}\u201d`);
    expect(host.textContent).not.toContain("Synthetic asthma paper");
  });

  it.each([
    ["citation", "Answer held back: citation check"],
    ["relevance", "Answer held back: relevance check"],
    ["output", "Answer held back: safety check"],
  ])("held back by the %s check shows %s and no claim text", async (check, text) => {
    h.runAnswer = async () => ({ status: "held_back", check, timings });
    await render();
    await click();
    expect(host.textContent).toContain(text);
    expect(host.textContent).not.toContain(LABEL);
    expect(host.querySelectorAll("a")).toHaveLength(0);
  });

  it.each(["no_webgpu", "out_of_memory", "load_failed", "timeout", "unreadable"])(
    "model_error %s shows No answer this time. and nothing else about it",
    async (code) => {
      h.runAnswer = async () => ({ status: "model_error", code, timings });
      await render();
      await click();
      expect(host.textContent).toContain("No answer this time.");
      expect(host.textContent).not.toContain(code);
      expect(host.textContent).not.toContain(LABEL);
    },
  );

  it("a run that throws a non-cancel error also shows No answer this time.", async () => {
    h.runAnswer = async () => {
      throw new Error("boom with secret text");
    };
    await render();
    await click();
    expect(host.textContent).toContain("No answer this time.");
    expect(host.textContent).not.toContain("secret text");
  });

  it("not_enough_evidence shows exactly the SPEC-016 text and no claim text", async () => {
    await render();
    await click();
    expect(host.textContent).toContain("Not enough evidence in these abstracts to answer.");
    expect(host.textContent).not.toContain(LABEL);
    expect(host.querySelectorAll("a")).toHaveLength(0);
  });
});

describe("AnswerPanel: running and cancelling", () => {
  it("shows download progress as a percent while loading", async () => {
    let finish!: (o: unknown) => void;
    h.runAnswer = (_i, deps) => {
      deps.onProgress?.(0.42);
      return new Promise((r) => (finish = r));
    };
    await render();
    await click();
    expect(host.textContent).toContain("42%");
    expect(button().disabled).toBe(true);
    await act(async () => finish({ status: "not_enough_evidence", timings }));
  });

  it("new props while generating abort the old run and remove the old answer", async () => {
    let first = true;
    h.runAnswer = (_i, _d, signal) => {
      if (!first) return Promise.resolve({ status: "not_enough_evidence", timings });
      first = false;
      return new Promise((_res, rej) => signal?.addEventListener("abort", () => rej(new DOMException("x", "AbortError"))));
    };
    await render({ question: "first question" });
    await click();
    const oldSignal = h.calls[0].signal!;
    expect(oldSignal.aborted).toBe(false);
    await render({ question: "second question" });
    await settle();
    expect(oldSignal.aborted).toBe(true);
    expect(host.textContent).not.toContain("No answer this time.");
    expect(button().disabled).toBe(false); // back to the idle button
  });

  it("new props remove a finished answer", async () => {
    h.runAnswer = async () => ({ status: "held_back", check: "relevance", timings });
    await render({ question: "one" });
    await click();
    expect(host.textContent).toContain("Answer held back: relevance check");
    await render({ question: "two" });
    expect(host.textContent).not.toContain("Answer held back");
  });

  it("the same papers with new citation counts (a new array) do not cancel or clear the answer", async () => {
    h.runAnswer = async () => ({ status: "held_back", check: "relevance", timings });
    await render({ question: "one", articles: [article()] });
    await click();
    await render({ question: "one", articles: [{ ...article(), citations: 7 }] });
    expect(host.textContent).toContain("Answer held back: relevance check");
  });

  it("an AbortError the visitor did not cause shows No answer this time. and frees the button", async () => {
    h.runAnswer = async () => {
      throw new DOMException("not from the visitor", "AbortError");
    };
    await render();
    await click();
    expect(host.textContent).toContain("No answer this time.");
    expect(button().disabled).toBe(false);
  });

  it("running with no progress report says something true, not Starting", async () => {
    let finish!: (o: unknown) => void;
    h.runAnswer = () => new Promise((r) => (finish = r));
    await render();
    await click();
    expect(host.textContent).toContain("Working on the answer…");
    expect(host.textContent).not.toContain("Starting");
    await act(async () => finish({ status: "not_enough_evidence", timings }));
  });

  it("the page's model is built once, across clicks and across panels (one engine on the GPU)", async () => {
    const second = document.createElement("div");
    document.body.appendChild(second);
    const root2 = createRoot(second);
    const props = { question: "asthma readmission", articles: [article()] };
    await act(async () => {
      root.render(createElement(AnswerPanel, props));
      root2.render(createElement(AnswerPanel, props));
    });
    expect(webLlm.created).toBe(0); // nothing is built before a click (R12)
    await click();
    await click(); // second click on the same panel
    await act(async () => (second.querySelector("button") as HTMLButtonElement).click());
    expect(h.calls).toHaveLength(3);
    expect(webLlm.created).toBe(1);
    await act(async () => root2.unmount());
    second.remove();
  });

  it("unmounting aborts the run", async () => {
    h.runAnswer = (_i, _d, signal) => new Promise((_r, rej) => signal?.addEventListener("abort", () => rej(new DOMException("x", "AbortError"))));
    await render();
    await click();
    const sig = h.calls[0].signal!;
    await act(async () => root.unmount());
    expect(sig.aborted).toBe(true);
    root = createRoot(host); // so afterEach can unmount
  });
});

describe("citation targets and notices", () => {
  it("the article card gives each evidence sentence an element with id s-<sentence id>", () => {
    const html = renderToStaticMarkup(
      createElement(ArticleCard, { article: article(), terms: [], citationsPending: false, showMetrics: false }),
    );
    expect(html).toContain('id="s-90:1"');
    expect(html).toContain('id="s-90:2"');
  });

  // Final M2 review, Important 1 (ACCEPT-SPEC-025-20261211): a quoted sentence that is not a best-matching sentence
  // still gets its target, in a "Quoted in the answer" list on its card, so each citation opens its sentence (R15).
  it("a quoted sentence that is not a best-matching sentence is shown on its card with id s-<id> (regression: dead citation links)", () => {
    const a = { ...article(), top: [S1] } as ArticleView;
    const html = renderToStaticMarkup(
      createElement(ArticleCard, { article: a, terms: [], citationsPending: false, showMetrics: false, quoted: [S2] }),
    );
    expect(html).toContain('aria-label="Quoted in the answer"');
    expect(html).toMatch(new RegExp(`id="s-90:2"><span[^>]*>${S2.text}</span></li>`));
    expect(html.split('id="s-90:2"')).toHaveLength(2); // exactly one element carries the id
  });

  it("a sentence both quoted and best-matching carries its id once, in the quoted list", () => {
    const html = renderToStaticMarkup(
      createElement(ArticleCard, { article: article(), terms: [], citationsPending: false, showMetrics: false, quoted: [S1] }),
    );
    expect(html.split('id="s-90:1"')).toHaveLength(2);
    const quotedPart = html.slice(html.indexOf('aria-label="Quoted in the answer"'), html.indexOf('aria-label="Best-matching sentences"'));
    expect(quotedPart).toContain('id="s-90:1"');
  });

  it("with nothing quoted the card has no quoted list", () => {
    const html = renderToStaticMarkup(
      createElement(ArticleCard, { article: article(), terms: [], citationsPending: false, showMetrics: false }),
    );
    expect(html).not.toContain("Quoted in the answer");
  });

  it("the privacy notice says Built with Llama and names the model hosts (SPEC-014 AC3, R17)", () => {
    vi.stubEnv("NEXT_PUBLIC_TEST_SHOW_ANSWER", "1"); // the answer-on builds (SPEC-019 D4); unstubbed below
    const html = renderToStaticMarkup(createElement(PrivacyNotice, { id: "n" }));
    expect(html).toContain("Built with Llama");
    expect(html).toContain("huggingface.co");
    expect(html).toContain("raw.githubusercontent.com");
    expect(html).toMatch(/after you click/i);
    vi.unstubAllEnvs();
  });
});

// ISSUE-019: R22 asks diagnostics to keep check results, but answer runs were never saved, so the live eval could not
// tell a timeout from an unreadable reply. Each finished answer run is now saved as step codes and times only.
describe("AnswerPanel: diagnostics (R22, ISSUE-019)", () => {
  const steps: AnswerOutcome["timings"] = [
    { name: "select_evidence", ms: 1 },
    { name: "generate", ms: 900 },
    { name: "verify", ms: 2 },
    { name: "generate", ms: 800 },
    { name: "verify", ms: 2 },
  ];

  it("a held-back answer saves one run with each step's code and the failed check last", async () => {
    h.runAnswer = async () => ({ status: "held_back", check: "relevance", timings: steps });
    await render({ question: "asthma readmission secret question" });
    await click();
    const runs = savedRuns();
    expect(runs).toHaveLength(1);
    expect(runs[0].resultCount).toBe(1);
    expect(runs[0].steps.map((s) => `${s.name}:${s.code}`)).toEqual([
      "select_evidence:ok",
      "generate:ok",
      "verify:retry",
      "generate:ok",
      "verify:relevance",
    ]);
    const stored = localStorage.getItem(STORAGE_KEY) ?? "";
    expect(stored).not.toContain("secret question");
    expect(stored).not.toContain(S1.text);
  });

  it("a model error saves its code (timeout), and an answer saves no claim text", async () => {
    h.runAnswer = async () => ({ status: "model_error", code: "timeout", timings: steps.slice(0, 2) });
    await render();
    await click();
    expect(savedRuns().at(-1)!.steps.at(-1)).toMatchObject({ name: "generate", code: "timeout" });
    h.runAnswer = async () => ({ status: "answered", timings: steps.slice(0, 3), claims: [{ text: "Claim text here.", citations: [S1] }] });
    await render({ question: "another question" });
    await click();
    expect(savedRuns()).toHaveLength(2);
    expect(localStorage.getItem(STORAGE_KEY)).not.toContain("Claim text here.");
  });

  it("a run that throws saves one answer step with the code error", async () => {
    h.runAnswer = async () => {
      throw new Error("boom with secret text");
    };
    await render();
    await click();
    expect(savedRuns().at(-1)!.steps).toEqual([expect.objectContaining({ name: "answer", code: "error" })]);
    expect(localStorage.getItem(STORAGE_KEY)).not.toContain("secret text");
  });

  it("a cancelled run saves nothing", async () => {
    h.runAnswer = (_i, _d, signal) => new Promise((_r, rej) => signal?.addEventListener("abort", () => rej(new DOMException("x", "AbortError"))));
    await render();
    await click();
    await render({ question: "a different question" });
    await settle();
    expect(savedRuns()).toHaveLength(0);
  });
});

// SPEC-017 D3: only the answer-eval build shows the words grounding named, as an attribute; never on screen or in storage.
describe("AnswerPanel: held-back words for the answer eval (SPEC-017 D3)", () => {
  afterEach(() => vi.unstubAllEnvs());
  const held = async () => ({ status: "held_back", check: "relevance", missingWords: ["have", "been"], timings }) as AnswerOutcome;

  it("with NEXT_PUBLIC_ANSWER_EVAL_HOOK=1 the held-back message carries data-held-back-words", async () => {
    vi.stubEnv("NEXT_PUBLIC_ANSWER_EVAL_HOOK", "1");
    h.runAnswer = held;
    await render();
    await click();
    const status = host.querySelector('[role="status"][data-held-back-words]');
    expect(status?.getAttribute("data-held-back-words")).toBe("have been");
    expect(host.textContent).not.toContain("been");
    expect(localStorage.getItem(STORAGE_KEY) ?? "").not.toContain("been");
  });

  it("without the flag no attribute is rendered", async () => {
    h.runAnswer = held;
    await render();
    await click();
    expect(host.querySelector("[data-held-back-words]")).toBeNull();
    expect(host.querySelector("[data-answer-eval-hook]")).toBeNull();
  });

  // Review of SPEC-017 D3: a reused server could serve out/ without the hook; the eval checks this mark before it starts.
  it("with the flag the answer section carries data-answer-eval-hook, before any answer", async () => {
    vi.stubEnv("NEXT_PUBLIC_ANSWER_EVAL_HOOK", "1");
    await render();
    expect(host.querySelector('section[data-answer-eval-hook="1"]')).not.toBeNull();
  });
});

// SPEC-021 D5, D6 (AC6), reworded by SPEC-023: an answer with dropped picks says so; the eval build alone exposes the count and words.
describe("AnswerPanel: dropped claims (SPEC-021)", () => {
  afterEach(() => vi.unstubAllEnvs());
  const answered = (droppedClaims: number, missingWords?: string[]) => async () =>
    ({ status: "answered", timings, claims: [{ text: "Readmission was studied.", citations: [S1] }], droppedClaims, missingWords }) as AnswerOutcome;

  it("one dropped claim shows the singular line under the answer", async () => {
    h.runAnswer = answered(1, ["asthma"]);
    await render();
    await click();
    expect(host.textContent).toContain("Left out 1 picked sentence that did not pass the checks.");
  });

  it("several dropped claims show the plural line", async () => {
    h.runAnswer = answered(3, ["asthma"]);
    await render();
    await click();
    expect(host.textContent).toContain("Left out 3 picked sentences that did not pass the checks.");
  });

  it("no dropped claims shows no line", async () => {
    h.runAnswer = answered(0);
    await render();
    await click();
    expect(host.textContent).toContain("Readmission was studied.");
    expect(host.textContent).not.toContain("Left out");
  });

  it("with NEXT_PUBLIC_ANSWER_EVAL_HOOK=1 the answer carries data-dropped-claims and data-held-back-words", async () => {
    vi.stubEnv("NEXT_PUBLIC_ANSWER_EVAL_HOOK", "1");
    h.runAnswer = answered(2, ["asthma", "copd"]);
    await render();
    await click();
    const answer = host.querySelector('[data-testid="answer"]');
    expect(answer?.getAttribute("data-dropped-claims")).toBe("2");
    expect(answer?.getAttribute("data-held-back-words")).toBe("asthma copd");
  });

  it("without the flag neither attribute is rendered", async () => {
    h.runAnswer = answered(2, ["asthma"]);
    await render();
    await click();
    expect(host.querySelector("[data-dropped-claims]")).toBeNull();
    expect(host.querySelector("[data-held-back-words]")).toBeNull();
  });
});

// SPEC-022 D7 (AC7): only the answer-eval build exposes a citation hold-back's problem lines, as an attribute.
describe("AnswerPanel: citation problems for the answer eval (SPEC-022)", () => {
  afterEach(() => vi.unstubAllEnvs());
  const held = async () =>
    ({
      status: "held_back",
      check: "citation",
      citationProblems: ["claim 1 cites no sentence", "claim 2 cites sentence(s) not found in this search: 99999999:1"],
      timings,
    }) as AnswerOutcome;

  it("with NEXT_PUBLIC_ANSWER_EVAL_HOOK=1 the held-back message carries data-citation-problems", async () => {
    vi.stubEnv("NEXT_PUBLIC_ANSWER_EVAL_HOOK", "1");
    h.runAnswer = held;
    await render();
    await click();
    const status = host.querySelector('[role="status"][data-citation-problems]');
    expect(status?.getAttribute("data-citation-problems")).toBe(
      "claim 1 cites no sentence | claim 2 cites sentence(s) not found in this search: 99999999:1",
    );
    expect(host.textContent).not.toContain("99999999");
    expect(localStorage.getItem(STORAGE_KEY) ?? "").not.toContain("99999999");
  });

  it("without the flag no attribute is rendered", async () => {
    h.runAnswer = held;
    await render();
    await click();
    expect(host.querySelector("[data-citation-problems]")).toBeNull();
  });
});

// SPEC-030 D3, D4 (AC5, AC6): the summary, the score chips and the score table, behind answerMetricsShown().
describe("AnswerPanel: summary, chips and table (SPEC-030 D3 D4)", () => {
  const T1 = { id: "90000001:1", pmid: "90000001", section: null, text: "The hazard ratio was 0.79 (0.72 to 0.87)." };
  const T2 = { id: "90000002:1", pmid: "90000002", section: null, text: "A narrative overview of asthma." };
  const SUMMARY_LABEL = "Summary written by code from the scores in the quoted sentences, not by the AI model.";
  const NOTE =
    "Counts and ranges only, from the quoted sentences. Scores of different kinds or papers are never combined, and no direction or effect is stated.";
  const hr = { kind: "hr", value: 0.79, interval: [0.72, 0.87], unit: null, sentenceId: T1.id, pmid: T1.pmid };
  const outcome = () => ({
    status: "answered",
    timings,
    claims: [
      { text: T1.text, citations: [T1] },
      { text: T2.text, citations: [T2] },
    ],
    findings: {
      quotes: [
        { sentenceId: T1.id, pmid: T1.pmid, metrics: [hr] },
        { sentenceId: T2.id, pmid: T2.pmid, metrics: [] },
      ],
      groups: [{ kind: "hr", unit: null, quotes: 1, low: 0.79, high: 0.79 }],
    },
  });
  const two = () => [article(), { ...article(), record: { ...article().record, pmid: "90000002" } } as ArticleView];

  afterEach(() => {
    vi.unstubAllEnvs();
    metricsSwitch.off = false;
  });

  it("with the answer shown but answerMetricsShown() false, shows quotes only (AC6, D1 switch)", async () => {
    vi.stubEnv("NEXT_PUBLIC_TEST_SHOW_ANSWER", "1");
    metricsSwitch.off = true;
    h.runAnswer = async () => outcome();
    await render({ articles: two() });
    await click();
    const text = host.textContent ?? "";
    expect(text).toContain(LABEL);
    expect(host.querySelectorAll('[data-testid="answer"] li')).toHaveLength(2);
    expect(text).not.toContain(SUMMARY_LABEL);
    expect(text).not.toContain("Hazard ratio");
    expect(text).not.toContain("No score in this sentence");
    expect(host.querySelector("table")).toBeNull();
  });

  it("orders summary label, summary, label, lead, quotes with chips, table (AC5)", async () => {
    vi.stubEnv("NEXT_PUBLIC_TEST_SHOW_ANSWER", "1");
    h.runAnswer = async () => outcome();
    await render({ articles: two() });
    await click();
    const text = host.querySelector('[data-testid="answer"]')!.textContent ?? "";
    const at = [
      SUMMARY_LABEL,
      "The model quoted 2 sentences from 2 of the 2 papers listed.",
      LABEL,
      LEAD,
      "Hazard ratio 0.79 (0.72 to 0.87)",
      "No score in this sentence",
      "Quotes reporting it",
      NOTE,
    ].map((t) => text.indexOf(t));
    expect(at.every((i) => i >= 0)).toBe(true);
    expect([...at]).toEqual([...at].sort((a, b) => a - b));
    const items = [...host.querySelectorAll('[data-testid="answer"] li')].map((li) => li.textContent ?? "");
    expect(items[0]).toContain("Hazard ratio 0.79 (0.72 to 0.87)");
    expect(items[1]).toContain("No score in this sentence");
    const heads = [...host.querySelectorAll("table th")].map((th) => th.textContent);
    expect(heads).toEqual(["Score", "Quotes reporting it", "Range"]);
    // S30-T3a: the table is named for screen readers, as the results table is.
    expect(host.querySelector("table caption")?.textContent).toBe("Scores in the quoted sentences");
    const cells = [...host.querySelectorAll("table tbody td")].map((td) => td.textContent);
    expect(cells).toEqual(["Hazard ratio", "1", "0.79"]);
  });

  it("writes a follow-up range with the unit once and the unit in the Score column", async () => {
    vi.stubEnv("NEXT_PUBLIC_TEST_SHOW_ANSWER", "1");
    const o = outcome();
    o.findings.groups = [{ kind: "follow_up", unit: "years", quotes: 2, low: 2, high: 5 } as never];
    h.runAnswer = async () => o;
    await render({ articles: two() });
    await click();
    const cells = [...host.querySelectorAll("table tbody td")].map((td) => td.textContent);
    expect(cells).toEqual(["Follow-up (years)", "2", "2 to 5 years"]);
  });

  // Before DECISION-SHOW-ANSWER-ON-20261217 the unset flag turned answer metrics off through answerShown(). The public
  // site now shows the answer, so the off state here is the SHOW_ANSWER_METRICS rollback on the public build.
  it("shows quotes only when answer metrics are off on the public site, without the flag (AC6)", async () => {
    vi.stubEnv("NEXT_PUBLIC_TEST_SHOW_ANSWER", "");
    metricsSwitch.off = true;
    h.runAnswer = async () => outcome();
    await render({ articles: two() });
    await click();
    const text = host.textContent ?? "";
    expect(text).toContain(LABEL);
    expect(host.querySelectorAll('[data-testid="answer"] li')).toHaveLength(2);
    expect(text).not.toContain(SUMMARY_LABEL);
    expect(text).not.toContain("Hazard ratio");
    expect(text).not.toContain("No score in this sentence");
    expect(host.querySelector("table")).toBeNull();
  });

  it("an answered outcome without findings renders quotes only", async () => {
    vi.stubEnv("NEXT_PUBLIC_TEST_SHOW_ANSWER", "1");
    h.runAnswer = async () => ({ status: "answered", timings, claims: [{ text: S1.text, citations: [S1] }] });
    await render();
    await click();
    expect(host.querySelectorAll('[data-testid="answer"] li')).toHaveLength(1);
    expect(host.textContent).not.toContain(SUMMARY_LABEL);
    expect(host.querySelector("table")).toBeNull();
  });

  it("cards still show no scores while metrics are off (AC6)", () => {
    vi.stubEnv("NEXT_PUBLIC_TEST_SHOW_ANSWER", "1");
    vi.stubEnv("NEXT_PUBLIC_TEST_SHOW_METRICS", "");
    const a = article();
    const s = { id: "90:9", pmid: "90", section: null, text: "AUC was 0.71." };
    const html = renderToStaticMarkup(
      createElement(ArticleCard, { article: { ...a, sentences: [s], top: [s] }, terms: [], citationsPending: false, quoted: [s] }),
    );
    expect(html).not.toContain("AUC 0.71");
  });
});

// SPEC-036 AC7 (D10): the panel is dark in both themes and has its heading and tag; nothing else changes.
describe("SPEC-036 AC7: the answer panel's look", () => {
  it("carries the dark scope, the Short answer heading and the Quotes only tag", async () => {
    await render();
    const section = host.querySelector('section[aria-label="Short answer"]')!;
    expect(section.classList.contains("dark")).toBe(true);
    expect(section.querySelector("h2")?.textContent).toBe("Short answer");
    expect(section.textContent).toContain("Quotes only");
    expect(button().textContent).toBe(`Write a short answer (downloads about ${ANSWER_MODEL_DOWNLOAD_MB} MB)`);
  });
});
