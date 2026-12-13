// SPEC-030 D5: results come in pages of 10, so a harness that wants every listed paper reads every page.
// Used by the live answers eval and the live MedCPT run (never by the fake-service specs, which count one page).
import { expect, type Page } from "@playwright/test";

const cardPmids = (page: Page): Promise<string[]> =>
  page.getByTestId("article-card").evaluateAll((els) => els.map((e) => e.getAttribute("data-pmid") ?? "").filter(Boolean));

/**
 * The PMIDs of every result card across all pages, in the order shown, then back on page 1 (so the page is as the
 * code after it expects). With one page there is no pager, and this reads the cards as they are. Call it with no
 * filter set: a filter shortens the list, and these harnesses never set one.
 */
export async function allResultPmids(page: Page): Promise<string[]> {
  const top = page.getByRole("navigation", { name: "Result pages, top" });
  const next = top.getByRole("button", { name: "Next", exact: true });
  const previous = top.getByRole("button", { name: "Previous", exact: true });
  const first = page.getByTestId("article-card").first();

  if ((await top.count()) === 0) return cardPmids(page);

  // Start from page 1, whatever page is open.
  while (await previous.isEnabled()) {
    const before = await first.getAttribute("data-pmid");
    await previous.click();
    await expect(first).not.toHaveAttribute("data-pmid", before ?? "");
  }
  const pmids: string[] = [];
  for (;;) {
    pmids.push(...(await cardPmids(page)));
    if (await next.isDisabled()) break;
    const before = await first.getAttribute("data-pmid");
    await next.click();
    await expect(first).not.toHaveAttribute("data-pmid", before ?? "");
  }
  // Back to page 1.
  while (await previous.isEnabled()) {
    const before = await first.getAttribute("data-pmid");
    await previous.click();
    await expect(first).not.toHaveAttribute("data-pmid", before ?? "");
  }
  return pmids;
}
