// @vitest-environment jsdom
// SPEC-019 AC2 (ISSUE-020): with the answer off, the results screen renders no answer panel and no answer button;
// with it on, it renders the panel. DECISION-SHOW-ANSWER-ON-20261217 turned it on for the public site, so the off
// state (the rollback) is reached by mocking answerShown(). Invented sentences only.
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";

import { AnswerSlot } from "@/components/results/results-screen";
import type { ArticleView } from "@/lib/graph";

const answer = vi.hoisted(() => ({ off: false }));
vi.mock("@/lib/config", async (orig) => {
  const real = await orig<typeof import("@/lib/config")>();
  return { ...real, answerShown: () => !answer.off && real.answerShown() };
});

afterEach(() => {
  vi.unstubAllEnvs();
  answer.off = false;
});

const S = { id: "90:1", pmid: "90", section: null, text: "An invented finding." };
const ARTICLES = [
  { rank: 1, sentences: [S], top: [S], record: { pmid: "90", retracted: false } } as unknown as ArticleView,
];
const html = () => renderToStaticMarkup(createElement(AnswerSlot, { question: "asthma readmission", articles: ARTICLES }));

describe("AnswerSlot (SPEC-019 D3)", () => {
  it("renders nothing with the answer off (rollback): no panel, no button, no mention of an answer", () => {
    answer.off = true;
    expect(html()).toBe("");
  });

  it("renders the answer panel on the public site, without the test-only flag (DECISION-SHOW-ANSWER-ON-20261217)", () => {
    vi.stubEnv("NEXT_PUBLIC_TEST_SHOW_ANSWER", "");
    const out = html();
    expect(out).toContain('aria-label="Short answer"');
    expect(out).toContain("Write a short answer");
  });

  it("renders the answer panel with the test-only flag on", () => {
    vi.stubEnv("NEXT_PUBLIC_TEST_SHOW_ANSWER", "1");
    const out = html();
    expect(out).toContain('aria-label="Short answer"');
    expect(out).toContain("Write a short answer");
  });
});
