// M4-T5e (T-053): the checks card's run link opens a new tab, so it says so to screen readers.
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ChecksCard } from "@/components/admin/info-cards";

const html = (link: { href: string; label: string } | null) =>
  renderToStaticMarkup(createElement(ChecksCard, { checks: { text: "Checks text", link } }));

describe("ChecksCard", () => {
  it("tells screen readers the run link opens in a new tab", () => {
    const out = html({ href: "https://example.test/o/r/actions/runs/9", label: "Open the run that built this page" });
    expect(out).toContain('target="_blank"');
    expect(out).toMatch(/<span class="sr-only">\s*\(opens in a new tab\)<\/span>/);
  });

  it("has no link and no new-tab text for a local build", () => {
    const out = html(null);
    expect(out).not.toContain("<a ");
    expect(out).not.toContain("opens in a new tab");
  });
});
