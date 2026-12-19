// SPEC-037 D8 (AC7): the "Results by year" chart counts the loaded papers, highlights the From/To range, reports
// papers with no year and has a text equivalent. Static markup on synthetic papers; no browser, no network.
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { YearChart, yearCounts } from "@/components/results/year-chart";
import type { ArticleView } from "@/lib/graph";

const paper = (pmid: string, year: number | null) =>
  ({ record: { pmid, year, retracted: false }, studyType: { label: "Unclassified", source: null } }) as unknown as ArticleView;

const LOADED = [paper("1", 2019), paper("2", 2021), paper("3", 2021), paper("4", null), paper("5", 2022)];
const render = (articles: ArticleView[], yearFrom = "", yearTo = "") =>
  renderToStaticMarkup(createElement(YearChart, { articles, yearFrom, yearTo }));
const bars = (html: string) =>
  [...html.matchAll(/data-testid="year-bar"[^>]*data-year="(\d+)"[^>]*data-count="(\d+)"[^>]*data-in-range="(true|false)"/g)].map(
    (m) => [Number(m[1]), Number(m[2]), m[3] === "true"] as const,
  );

describe("yearCounts", () => {
  it("counts every year from the first to the last, gaps as zero, and the papers with no year", () => {
    expect(yearCounts(LOADED)).toEqual({
      years: [
        { year: 2019, count: 1 },
        { year: 2020, count: 0 },
        { year: 2021, count: 2 },
        { year: 2022, count: 1 },
      ],
      noYear: 1,
    });
  });
  it("is empty with no dated papers", () => {
    expect(yearCounts([paper("4", null)])).toEqual({ years: [], noYear: 1 });
    expect(yearCounts([])).toEqual({ years: [], noYear: 0 });
  });
});

describe("YearChart", () => {
  it("is titled and says what it counts", () => {
    const html = render(LOADED);
    expect(html).toContain("Results by year");
    expect(html).toContain("Of the 5 papers loaded");
  });

  it("draws one bar a year, every bar in range with no From/To", () => {
    expect(bars(render(LOADED))).toEqual([
      [2019, 1, true],
      [2020, 0, true],
      [2021, 2, true],
      [2022, 1, true],
    ]);
  });

  it("highlights only the bars inside From/To, and ignores a From/To that isn't a number", () => {
    expect(bars(render(LOADED, "2020", "2021")).map(([y, , inRange]) => [y, inRange])).toEqual([
      [2019, false],
      [2020, true],
      [2021, true],
      [2022, false],
    ]);
    expect(bars(render(LOADED, "abc", "")).every(([, , inRange]) => inRange)).toBe(true);
  });

  it("counts papers with no year in words, singular and plural", () => {
    expect(render(LOADED)).toContain("1 paper has no year");
    expect(render([...LOADED, paper("6", null)])).toContain("2 papers have no year");
    expect(render(LOADED.filter((a) => a.record.year !== null))).not.toContain("no year");
  });

  it("has a text equivalent and hides the drawn bars from screen readers", () => {
    const html = render(LOADED);
    expect(html).toMatch(/<ul class="sr-only">.*<li>2021: 2 papers<\/li>.*<\/ul>/);
    expect(html).toContain("<li>2019: 1 paper</li>");
    expect(html).not.toContain("<li>2020:");
    expect(html).toMatch(/aria-hidden="true"[^>]*data-testid="year-bars"/);
  });

  it("is display only: the bars are not buttons or links", () => {
    const html = render(LOADED);
    expect(html).not.toMatch(/<button|<a /);
  });

  it("shows only the words when no loaded paper states a year", () => {
    const html = render([paper("4", null)]);
    expect(html).not.toContain('data-testid="year-bar"');
    expect(html).toContain("1 paper has no year");
  });
});
