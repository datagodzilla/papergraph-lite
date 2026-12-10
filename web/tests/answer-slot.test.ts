// @vitest-environment jsdom
// SPEC-019 AC2 (ISSUE-020): with the answer off, the results screen renders no answer panel and no answer button;
// with the test-only flag on, it renders the panel as before. Invented sentences only.
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";

import { AnswerSlot } from "@/components/results/results-screen";
import type { ArticleView } from "@/lib/graph";

afterEach(() => {
  vi.unstubAllEnvs();
});

const S = { id: "90:1", pmid: "90", section: null, text: "An invented finding." };
const ARTICLES = [
  { rank: 1, sentences: [S], top: [S], record: { pmid: "90", retracted: false } } as unknown as ArticleView,
];
const html = () => renderToStaticMarkup(createElement(AnswerSlot, { question: "asthma readmission", articles: ARTICLES }));

describe("AnswerSlot (SPEC-019 D3)", () => {
  it("renders nothing with the answer off: no panel, no button, no mention of an answer", () => {
    vi.stubEnv("NEXT_PUBLIC_TEST_SHOW_ANSWER", "");
    expect(html()).toBe("");
  });

  it("renders the answer panel with the test-only flag on", () => {
    vi.stubEnv("NEXT_PUBLIC_TEST_SHOW_ANSWER", "1");
    const out = html();
    expect(out).toContain('aria-label="Short answer"');
    expect(out).toContain("Write a short answer");
  });
});
