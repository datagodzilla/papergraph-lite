// SPEC-011 AC3 and AC4 (component level): the card and the table with the metrics switch off and on.
// Rendered to static markup on one synthetic article; no browser, no network.
import { createElement, isValidElement, type ReactElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { ArticleCard } from "@/components/results/article-card";
import { Filters as FilterPanel, NO_FILTERS, applyFilters, filtersActive, type Filters } from "@/components/results/filters";
import { ResultsTable } from "@/components/results/results-table";
import { SearchForm } from "@/components/results/search-form";
import { EXAMPLE_QUESTIONS } from "@/lib/config";
import type { Metric } from "@/lib/evidence/metrics";
import type { ArticleView } from "@/lib/graph";

const S1 = { id: "90:1", pmid: "90", section: null, text: "Asthma readmission was studied in 1200 patients." };
const S2 = { id: "90:2", pmid: "90", section: null, text: "AUC was 0.71 (95% CI 0.69-0.73)." };
const S3 = { id: "90:3", pmid: "90", section: null, text: "Patients with prior stroke were excluded." };

function article(over: Partial<ArticleView> = {}): ArticleView {
  return {
    record: {
      pmid: "90",
      title: "Synthetic asthma paper",
      abstract: [{ label: null, text: `${S1.text} ${S2.text} ${S3.text}` }],
      mesh: [],
      keywords: [],
      articleTypes: ["Randomized Controlled Trial"],
      journal: "Synthetic Journal",
      year: 2021,
      retracted: false,
      titleSource: "article",
    },
    rank: 1,
    sentences: [S1, S2, S3],
    top: [S1],
    criteria: [S3],
    metrics: [],
    studyType: { label: "Randomized controlled trial", source: "article_type" },
    citations: 5,
    ...over,
  };
}

// SPEC-031 D4: ArticleView.metrics is always []; the page's labelled metrics reach the card and the table by prop.
const METRICS: Metric[] = [
  { kind: "n", value: 1200, unit: null, interval: null, raw: "1200", sentenceId: "90:1" },
  { kind: "auc", value: 0.71, unit: null, interval: [0.69, 0.73], raw: "0.71", sentenceId: "90:2" },
];
const card = (showMetrics: boolean, a = article(), metrics: Metric[] = METRICS) =>
  renderToStaticMarkup(createElement(ArticleCard, { article: a, terms: ["asthma"], citationsPending: false, showMetrics, metrics }));
const table = (showMetrics: boolean, a = article(), metrics: Metric[] = METRICS) =>
  renderToStaticMarkup(
    createElement(ResultsTable, {
      articles: [a],
      terms: ["asthma"],
      citationsPending: false,
      showMetrics,
      metrics: new Map([[a.record.pmid, metrics]]),
    }),
  );
const headers = (html: string) => [...html.matchAll(/<th\b[^<]*?>([^<]*)<\/th>/g)].map((m) => m[1]);

describe("ArticleCard", () => {
  it("off: no Metrics section, no 'Not stated in the abstract', other sections intact", () => {
    for (const metrics of [[], METRICS]) {
      const html = card(false, article(), metrics);
      expect(html).not.toContain('aria-label="Metrics"');
      expect(html).not.toMatch(/>Metrics</);
      expect(html).not.toContain("Not stated in the abstract");
      expect(html).not.toContain("From the abstract");
      expect(html).toContain("Best-matching sentences");
      expect(html).toContain("Possible inclusion or exclusion criteria");
      expect(html).toContain("Randomized controlled trial");
      expect(html).toContain("Citations: 5");
    }
  });

  it("on: shows today's metric text", () => {
    const html = card(true);
    expect(html).toContain('aria-label="Metrics"');
    expect(html).toContain("AUC 0.71 (0.69 to 0.73)");
    expect(html).toContain("From the abstract");
    expect(card(true, article(), [])).toContain("Not stated in the abstract");
  });
});

describe("ResultsTable", () => {
  it("off: no Sample size or Metrics column; keeps Rank, Title, Year, Study type and Citations", () => {
    const html = table(false);
    expect(headers(html)).toEqual(["Rank", "Title", "Year", "Study type", "Citations"]);
    expect(html).not.toContain("Not stated in the abstract");
    expect(html).not.toContain("1,200");
    expect(html).toContain("Randomized controlled trial");
  });

  it("on: has the Sample size and Metrics columns", () => {
    const html = table(true);
    expect(headers(html)).toEqual(["Rank", "Title", "Year", "Study type", "Sample size", "Metrics", "Citations"]);
    expect(html).toContain("1,200");
    expect(html).toContain("AUC 0.71 (0.69 to 0.73)");
  });
});

// SPEC-012 D6 (AC13, T-024): a note says when the title isn't PubMed's English title.
describe("title note", () => {
  const titled = (titleSource: "article" | "vernacular" | "missing", title: string) =>
    article({ record: { ...article().record, title, titleSource } });
  const VERN = titled("vernacular", "Étude inventée (synthétique).");
  const MISSING = titled("missing", "Title not available in English");

  it("card: 'Original-language title' or 'No English title', and nothing for a normal title", () => {
    expect(card(false, VERN)).toContain("Original-language title");
    expect(card(false, VERN)).toContain("Étude inventée (synthétique).");
    expect(card(false, MISSING)).toContain("No English title");
    expect(card(false, MISSING)).toContain("Title not available in English");
    for (const html of [card(false), card(true)]) {
      expect(html).not.toContain("Original-language title");
      expect(html).not.toContain("No English title");
    }
  });

  it("table: the same notes in the Title cell, and nothing for a normal title", () => {
    expect(table(false, VERN)).toContain("Original-language title");
    expect(table(false, MISSING)).toContain("No English title");
    for (const html of [table(false), table(true)]) {
      expect(html).not.toContain("Original-language title");
      expect(html).not.toContain("No English title");
    }
  });
});

// SPEC-030 D7 (S5, S6): three example buttons under the search box.
type Props = { type?: string; disabled?: boolean; onClick?: () => void; children?: ReactNode };

/** Calls SearchForm as a function and collects every button element it returns (no DOM needed). */
function buttonsOf(node: ReactNode, out: ReactElement<Props>[] = []): ReactElement<Props>[] {
  if (Array.isArray(node)) node.forEach((n) => buttonsOf(n, out));
  else if (isValidElement<Props>(node)) {
    if (node.props.type === "button" || node.props.type === "submit") out.push(node);
    buttonsOf(node.props.children, out);
  }
  return out;
}

function form(busy: boolean, onExample: (q: string) => void) {
  const props = { question: "", onQuestionChange: () => {}, onSearch: () => {}, onExample, busy };
  return { markup: renderToStaticMarkup(createElement(SearchForm, props)), tree: SearchForm(props) };
}

describe("SearchForm examples (SPEC-030 D7)", () => {
  it("renders the label and one button per example, after the privacy notice and the submit button, so Tab from the question reaches Search PubMed first (I1)", () => {
    const { markup } = form(false, () => {});
    expect(markup).toContain("Try an example:");
    for (const q of EXAMPLE_QUESTIONS) expect(markup).toContain(q);
    const order = ["question-note", "Search PubMed", "Try an example:", EXAMPLE_QUESTIONS[0]].map((t) => markup.lastIndexOf(t));
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    expect(markup).toMatch(/role="group"/);
  });

  it("the example buttons are type=button, so they never submit the form", () => {
    const examples = buttonsOf(form(false, () => {}).tree).filter((b) => b.props.type === "button");
    expect(examples).toHaveLength(3);
  });

  it("a click calls onExample with that example's text", () => {
    const calls: string[] = [];
    const examples = buttonsOf(form(false, (q) => calls.push(q)).tree).filter((b) => b.props.type === "button");
    examples.forEach((b) => b.props.onClick?.());
    expect(calls).toEqual([...EXAMPLE_QUESTIONS]);
  });

  it("while busy, all three example buttons are disabled; otherwise none is", () => {
    const idle = buttonsOf(form(false, () => {}).tree).filter((b) => b.props.type === "button");
    const busy = buttonsOf(form(true, () => {}).tree).filter((b) => b.props.type === "button");
    expect(idle.every((b) => !b.props.disabled)).toBe(true);
    expect(busy).toHaveLength(3);
    expect(busy.every((b) => b.props.disabled === true)).toBe(true);
  });
});

// T7W: the Metrics text says what is happening to a paper's numbers (DECISION-METRICS-WAITING-TEXT-20261214).
describe("metrics waiting text", () => {
  type St = "unavailable" | "no_webgpu" | "waiting" | "labelled" | "failed";
  const TEXT: Record<Exclude<St, "labelled">, string> = {
    unavailable: "Load the model to see metrics",
    no_webgpu: "Metrics need a browser with WebGPU",
    waiting: "Reading the numbers…",
    failed: "Couldn't read the numbers",
  };
  // Static markup escapes the apostrophe, so the markup is unescaped before the text is looked for.
  const plain = (html: string) => html.replaceAll("&#x27;", "'");
  const cardIn = (metricsState: St, metrics: Metric[] = []) =>
    plain(renderToStaticMarkup(
      createElement(ArticleCard, { article: article(), terms: [], citationsPending: false, showMetrics: true, metrics, metricsState }),
    ));
  const tableIn = (metricsState: St, metrics: Metric[] = []) =>
    plain(renderToStaticMarkup(
      createElement(ResultsTable, {
        articles: [article()],
        terms: [],
        citationsPending: false,
        showMetrics: true,
        metrics: new Map([["90", metrics]]),
        metricsState,
      }),
    ));
  const count = (html: string, text: string) => html.split(text).length - 1;

  it.each(["unavailable", "no_webgpu", "waiting", "failed"] as const)("card, %s: shows its own text only", (st) => {
    const html = cardIn(st);
    expect(html).toContain(TEXT[st]);
    for (const other of Object.values(TEXT).filter((t) => t !== TEXT[st])) expect(html).not.toContain(other);
    expect(html).not.toContain("Not stated in the abstract");
  });

  it("card, labelled: its metrics, or Not stated when it has none", () => {
    expect(cardIn("labelled", METRICS)).toContain("AUC 0.71 (0.69 to 0.73)");
    expect(cardIn("labelled")).toContain("Not stated in the abstract");
    expect(cardIn("labelled")).not.toContain("Reading the numbers…");
  });

  it("card: with metrics switched off, no state text appears", () => {
    for (const st of ["unavailable", "no_webgpu", "waiting", "failed"] as const) {
      const html = renderToStaticMarkup(
        createElement(ArticleCard, { article: article(), terms: [], citationsPending: false, showMetrics: false, metricsState: st }),
      );
      for (const t of Object.values(TEXT)) expect(html).not.toContain(t);
    }
  });

  it.each(["unavailable", "no_webgpu", "waiting", "failed"] as const)("table, %s: both cells show its text", (st) => {
    const html = tableIn(st);
    expect(count(html, TEXT[st])).toBe(2);
    expect(html).not.toContain("Not stated in the abstract");
  });

  it("table, labelled: each cell falls back to Not stated on its own", () => {
    const html = tableIn("labelled", [METRICS[1]!]); // an AUC and no sample size
    expect(html).toContain("AUC 0.71 (0.69 to 0.73)");
    expect(count(html, "Not stated in the abstract")).toBe(1);
    expect(count(tableIn("labelled"), "Not stated in the abstract")).toBe(2);
  });

  it("table: a per-paper map sets each row's state, and a missing paper reads as waiting", () => {
    const a2 = article({ record: { ...article().record, pmid: "91" }, rank: 2 });
    const html = plain(renderToStaticMarkup(
      createElement(ResultsTable, {
        articles: [article(), a2],
        terms: [],
        citationsPending: false,
        showMetrics: true,
        metrics: new Map(),
        metricsState: new Map<string, St>([["90", "failed"]]),
      }),
    ));
    expect(count(html, TEXT.failed)).toBe(2);
    expect(count(html, TEXT.waiting)).toBe(2);
  });
});

// SPEC-036 AC6 (D8): the card's new look, filled only from the record; every section it had stays.
describe("SPEC-036 AC6: the paper card", () => {
  const S4 = { id: "90:4", pmid: "90", section: "RESULTS", text: "Asthma readmission fell." };
  const render = (over: Partial<ArticleView> = {}, maxCitations?: number) =>
    renderToStaticMarkup(
      createElement(ArticleCard, {
        article: article(over),
        terms: ["asthma"],
        citationsPending: false,
        showMetrics: true,
        metrics: METRICS,
        ...(maxCitations === undefined ? {} : { maxCitations }),
      }),
    );

  it("shows the rank in a tile and the study type as a tinted badge", () => {
    const html = render();
    expect(html).toMatch(/data-testid="rank"[^>]*>1</);
    expect(html).toMatch(/data-tint="ember"[^>]*>Randomized controlled trial</);
  });

  it("gives each listed sentence its ID chip, and its section when the abstract labels one", () => {
    const html = render({ sentences: [S1, S4], top: [S1, S4] });
    expect([...html.matchAll(/data-testid="sentence-id"[^>]*>([^<]+)</g)].map((m) => m[1])).toEqual(["90:1", "90:4"]);
    expect(html).toMatch(/data-testid="sentence-section"[^>]*>RESULTS</);
  });

  it("scales the citation bar to the page's most-cited paper, and leaves it out without counts", () => {
    expect(render({ citations: 5 }, 10)).toMatch(/data-testid="citation-bar"[^>]*style="width:50%"/);
    expect(render({ citations: 10 }, 10)).toMatch(/data-testid="citation-bar"[^>]*style="width:100%"/);
    expect(render({ citations: null }, 10)).not.toContain('data-testid="citation-bar"');
    expect(render({ citations: 0 }, 0)).toMatch(/data-testid="citation-bar"[^>]*style="width:0%"/);
  });

  it("keeps the PubMed link's name and every section", () => {
    const html = render();
    expect(html).toMatch(/<a[^>]*href="https:\/\/pubmed\.ncbi\.nlm\.nih\.gov\/90\/"[^>]*>PubMed 90/);
    for (const h of ["Best-matching sentences", "Metrics", "Possible inclusion or exclusion criteria", "Full abstract"]) expect(html).toContain(h);
  });

  it("marks a paper the answer quotes", () => {
    const html = renderToStaticMarkup(
      createElement(ArticleCard, { article: article(), terms: [], citationsPending: false, quoted: [S1] }),
    );
    expect(html).toContain("Quoted in the answer");
    expect(html).toMatch(/data-testid="quoted-badge"/);
  });
});

describe("SPEC-037: paper details on the card (AC3, AC4, AC6)", () => {
  const BIB = {
    authors: [
      { last: "Exampleton", initials: "AM" },
      { last: "Placeholder", initials: "B" },
    ],
    volume: "12",
    issue: "3",
    pages: "45-67",
    doi: "10.0000/synthetic.101",
    journalAbbrev: "Synth J",
  };
  const withBib = (bib: typeof BIB | undefined, mesh = article().record.mesh) =>
    article({ record: { ...article().record, bib, mesh } });
  const render = (a: ArticleView) =>
    renderToStaticMarkup(createElement(ArticleCard, { article: a, terms: [], citationsPending: false, showMetrics: false }));

  it("D3: shows the first author and et al., with every name in the title attribute", () => {
    const html = render(withBib(BIB));
    expect(html).toMatch(/data-testid="author-line"[^>]*title="Exampleton AM, Placeholder B"[^>]*>Exampleton AM et al\.</);
  });

  it("D3: no author line when PubMed lists no authors", () => {
    expect(render(withBib({ ...BIB, authors: [] }))).not.toContain('data-testid="author-line"');
    expect(render(withBib(undefined))).not.toContain('data-testid="author-line"');
  });

  it("D4: meta line reads journal, year;volume(issue):pages, PMID and the DOI as a doi.org link", () => {
    const html = render(withBib(BIB));
    expect(html).toContain("2021;12(3):45-67");
    expect(html).toContain("PMID 90");
    expect(html).toMatch(/<a[^>]*href="https:\/\/doi\.org\/10\.0000\/synthetic\.101"[^>]*>doi: 10\.0000\/synthetic\.101<\/a>/);
  });

  it("D4: drops missing parts cleanly and keeps today's text with no details", () => {
    const html = render(withBib({ ...BIB, issue: "", pages: "", doi: "" }));
    expect(html).toContain("2021;12");
    expect(html).not.toContain("2021;12(");
    expect(html).not.toContain("doi.org");
    const bare = render(withBib(undefined));
    expect(bare).toContain("2021");
    expect(bare).not.toContain("doi:");
  });

  it("D4: citations name iCite as their source, and keep 'Citations: N'", () => {
    const html = render(withBib(BIB));
    expect(html).toContain("Citations: 5");
    expect(html).toContain("· iCite");
  });

  it("D5: MeSH chips in PubMed's order, major topics with an asterisk and the note", () => {
    const mesh = [
      { code: "D1", name: "Patient Readmission", major: true as const },
      { code: "D2", name: "Humans" },
    ];
    const html = render(withBib(BIB, mesh));
    const chips = [...html.matchAll(/data-testid="mesh-term"[^>]*>([^<]*)(?:<[^>]*>([^<]*)<\/[^>]*>)?/g)].map((m) => m[1] + (m[2] ?? ""));
    expect(chips).toEqual(["Patient Readmission*", "Humans"]);
    expect(html).toContain('aria-label="MeSH terms"');
    expect(html).toContain("* major topic");
  });

  it("D5: no MeSH row without terms, and no note without a major topic", () => {
    expect(render(withBib(BIB, []))).not.toContain('aria-label="MeSH terms"');
    const html = render(withBib(BIB, [{ code: "D2", name: "Humans" }]));
    expect(html).toContain('aria-label="MeSH terms"');
    expect(html).not.toContain("major topic");
  });

  it("D6, D7: Cite (closed) and Copy PMID buttons sit beside the PubMed link", () => {
    const html = render(withBib(BIB));
    expect(html).toMatch(/<button[^>]*aria-expanded="false"[^>]*>.*?Cite<\/button>/);
    expect(html).toMatch(/<button[^>]*>Copy PMID<\/button>/);
    expect(html).not.toContain('aria-label="Cite this paper"');
    expect(html).toContain("PubMed 90");
  });
});

describe("SPEC-037: narrow-down filters (AC8)", () => {
  const typed = (pmid: string, label: string, year: number | null, retracted = false) =>
    article({ record: { ...article().record, pmid, year, retracted }, studyType: { label, source: null } });
  const ALL = [
    typed("1", "Review", 2021),
    typed("2", "Randomized controlled trial", 2023),
    typed("3", "Review", 2019, true),
    typed("4", "Cohort study", null),
  ];
  const pmids = (f: Partial<Filters>) => applyFilters(ALL, { ...NO_FILTERS, ...f }).map((a) => a.record.pmid);

  it("none ticked shows every paper, retracted ones included", () => {
    expect(pmids({})).toEqual(["1", "2", "3", "4"]);
  });
  it("one ticked type shows only that type", () => {
    expect(pmids({ studyTypes: ["Review"] })).toEqual(["1", "3"]);
  });
  it("several ticked types show papers of any of them", () => {
    expect(pmids({ studyTypes: ["Review", "Cohort study"] })).toEqual(["1", "3", "4"]);
  });
  it("hide retracted drops retracted papers", () => {
    expect(pmids({ hideRetracted: true })).toEqual(["1", "2", "4"]);
  });
  it("types, hide retracted and the year range combine", () => {
    expect(pmids({ studyTypes: ["Review", "Randomized controlled trial"], hideRetracted: true, yearFrom: "2022" })).toEqual(["2"]);
    expect(pmids({ studyTypes: ["Review"], yearTo: "2020" })).toEqual(["3"]);
  });
  it("NO_FILTERS has no ticked type and shows retracted papers", () => {
    expect(NO_FILTERS).toEqual({ studyTypes: [], yearFrom: "", yearTo: "", hideRetracted: false });
    expect(filtersActive(NO_FILTERS)).toBe(false);
    expect(filtersActive({ ...NO_FILTERS, hideRetracted: true })).toBe(true);
    expect(filtersActive({ ...NO_FILTERS, studyTypes: ["Review"] })).toBe(true);
    expect(filtersActive({ ...NO_FILTERS, yearTo: "2020" })).toBe(true);
  });

  const sidebar = (value: Filters = NO_FILTERS) =>
    renderToStaticMarkup(createElement(FilterPanel, { articles: ALL, value, onChange: () => undefined }));

  it("lists each loaded study type as a checkbox with its count, sorted by name", () => {
    const html = sidebar();
    const boxes = [...html.matchAll(/<input[^>]*type="checkbox"[^>]*data-type="([^"]+)"/g)].map((m) => m[1]);
    expect(boxes).toEqual(["Cohort study", "Randomized controlled trial", "Review"]);
    expect(html).toMatch(/data-testid="type-count"[^>]*>2</);
    expect(html).not.toContain('id="f-type"');
  });
  it("has the hide retracted checkbox, off by default, the year fields and the year chart", () => {
    const html = sidebar();
    expect(html).toMatch(/<input[^>]*id="f-retracted"[^>]*type="checkbox"(?![^>]*checked)[^>]*>/);
    expect(html).toContain("Hide retracted papers");
    expect(html).toContain('id="f-from"');
    expect(html).toContain('id="f-to"');
    expect(html).toContain("Results by year");
  });
  it("shows ticked boxes as checked, and a Clear filters button only while a filter is set", () => {
    expect(sidebar()).not.toContain("Clear filters");
    const html = sidebar({ ...NO_FILTERS, studyTypes: ["Review"], hideRetracted: true });
    const input = (attr: string) => html.match(new RegExp(`<input[^>]*${attr}[^>]*>`))![0];
    expect(input('data-type="Review"')).toContain('checked=""');
    expect(input('data-type="Cohort study"')).not.toContain("checked");
    expect(input('id="f-retracted"')).toContain('checked=""');
    expect(html).toContain("Clear filters");
  });
});
