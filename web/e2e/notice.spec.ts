import { expect, test } from "@playwright/test";

// AC21 (SPEC-004 D2, D3). The admin page (M4, SPEC-029 D16) carries the same notice.
const PAGES = ["/papergraph-lite/", "/papergraph-lite/admin/"];

const POLICIES = "https://www.ncbi.nlm.nih.gov/home/about/policies/";

for (const path of PAGES) {
  test(`AC21: ${path} shows NLM's attribution and the policies link`, async ({ page }) => {
    await page.goto(path);
    const notice = page.getByTestId("data-notice");
    await expect(notice).toContainText("PubMed data courtesy of the U.S. National Library of Medicine");
    await expect(notice).toContainText("NLM and NCBI don't endorse this site");
    await expect(notice).toContainText(
      "Records are fetched live from PubMed when you search. Abstracts may be under copyright held by their publishers or authors.",
    );
    const link = notice.getByRole("link", { name: "NCBI's disclaimer and copyright notice" });
    await expect(link).toHaveAttribute("href", POLICIES);
    await expect(link).toHaveAttribute("rel", /noopener/);
  });

  test(`AC21: ${path} hovering over or following the link makes no fetch from the page`, async ({ page }) => {
    const outside: string[] = [];
    await page.route("**/*", (route) => {
      const url = route.request().url();
      if (/^(data|blob|about):/.test(url) || new URL(url).hostname === "127.0.0.1") return route.continue();
      outside.push(url);
      return route.abort();
    });
    await page.goto(path);
    const link = page.getByTestId("data-notice").getByRole("link");
    await link.hover();
    // Stop the browser from opening the new tab, so only the page's own requests are counted.
    await link.evaluate((a) => a.addEventListener("click", (e) => e.preventDefault()));
    await link.click();
    await page.waitForTimeout(300);
    expect(outside).toEqual([]);
  });
}
