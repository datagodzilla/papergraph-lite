// @vitest-environment jsdom
// SPEC-037 D6 and D7 (AC6): the Cite panel opens with three styles, and the copy buttons report what happened.
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { PaperActions } from "@/components/results/paper-actions";
import type { PubmedRecord } from "@/lib/types";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const REC: PubmedRecord = {
  pmid: "90000101",
  title: "An invented comparison (synthetic).",
  titleSource: "article",
  abstract: [],
  mesh: [],
  keywords: [],
  articleTypes: [],
  journal: "Journal of Invented Cardiology",
  year: 2024,
  retracted: false,
  bib: { authors: [{ last: "Exampleton", initials: "AM" }], volume: "12", issue: "3", pages: "45-67", doi: "", journalAbbrev: "J Invent Cardiol" },
};

let host: HTMLDivElement;
let root: Root;
beforeEach(() => {
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
});
afterEach(() => {
  act(() => root.unmount());
  host.remove();
  vi.unstubAllGlobals();
});

const button = (name: string) =>
  [...host.querySelectorAll("button")].find((b) => b.textContent?.trim() === name) as HTMLButtonElement;
const flush = () => act(async () => {});

describe("PaperActions", () => {
  it("Cite opens a panel with AMA, APA and NLM, and closes again", async () => {
    act(() => root.render(createElement(PaperActions, { record: REC })));
    const cite = button("Cite");
    expect(cite.getAttribute("aria-expanded")).toBe("false");
    act(() => cite.click());
    expect(cite.getAttribute("aria-expanded")).toBe("true");
    const panel = host.querySelector('[aria-label="Cite this paper"]');
    expect(panel?.textContent).toContain("AMA");
    expect(panel?.textContent).toContain("APA");
    expect(panel?.textContent).toContain("NLM");
    expect(panel?.textContent).toContain("Exampleton AM. An invented comparison (synthetic). J Invent Cardiol. 2024;12(3):45-67. PMID: 90000101.");
    act(() => cite.click());
    expect(host.querySelector('[aria-label="Cite this paper"]')).toBeNull();
  });

  it("Copy PMID writes the PMID and says Copied", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal("navigator", { ...navigator, clipboard: { writeText } });
    act(() => root.render(createElement(PaperActions, { record: REC })));
    act(() => button("Copy PMID").click());
    await flush();
    expect(writeText).toHaveBeenCalledWith("90000101");
    expect(host.querySelector('[role="status"]')?.textContent).toBe("Copied");
  });

  it("says Copy failed when the clipboard refuses, or isn't there", async () => {
    vi.stubGlobal("navigator", { ...navigator, clipboard: { writeText: vi.fn().mockRejectedValue(new Error("denied")) } });
    act(() => root.render(createElement(PaperActions, { record: REC })));
    act(() => button("Copy PMID").click());
    await flush();
    expect(host.querySelector('[role="status"]')?.textContent).toBe("Copy failed");

    vi.stubGlobal("navigator", { ...navigator, clipboard: undefined });
    act(() => button("Copy PMID").click());
    await flush();
    expect(host.querySelector('[role="status"]')?.textContent).toBe("Copy failed");
  });
});
