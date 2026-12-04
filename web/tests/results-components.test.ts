// SPEC-011 AC3 and AC4 (component level): the card and the table with the metrics switch off and on.
// Rendered to static markup on one synthetic article; no browser, no network.
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { ArticleCard } from "@/components/results/article-card";
import { ResultsTable } from "@/components/results/results-table";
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
    },
    rank: 1,
    sentences: [S1, S2, S3],
    top: [S1],
    criteria: [S3],
    metrics: [
      { kind: "n", value: 1200, unit: null, interval: null, raw: "1200", sentenceId: "90:1" },
      { kind: "auc", value: 0.71, unit: null, interval: [0.69, 0.73], raw: "0.71", sentenceId: "90:2" },
    ],
    studyType: { label: "Randomized controlled trial", source: "article_type" },
    citations: 5,
    ...over,
  };
}

const card = (showMetrics: boolean, a = article()) =>
  renderToStaticMarkup(createElement(ArticleCard, { article: a, terms: ["asthma"], citationsPending: false, showMetrics }));
const table = (showMetrics: boolean, a = article()) =>
  renderToStaticMarkup(createElement(ResultsTable, { articles: [a], terms: ["asthma"], citationsPending: false, showMetrics }));
const headers = (html: string) => [...html.matchAll(/<th\b[^<]*?>([^<]*)<\/th>/g)].map((m) => m[1]);

describe("ArticleCard", () => {
  it("off: no Metrics section, no 'Not stated in the abstract', other sections intact", () => {
    for (const a of [article({ metrics: [] }), article()]) {
      const html = card(false, a);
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
    expect(card(true, article({ metrics: [] }))).toContain("Not stated in the abstract");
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
