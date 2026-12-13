// SPEC-030 D5 (S1, S2; AC8): results come in pages of 10. Runs in metrics-off and metrics-on, against 25 synthetic
// papers; every outside service is routed, none is real. Later SPEC-030 tests reuse `fakeServices` and `search`.
import { expect, test, type Page } from "@playwright/test";

const COUNT = 25;
const PAPERS = Array.from({ length: COUNT }, (_, i) => ({
  pmid: String(90000001 + i),
  title: `Asthma readmission paper ${i + 1} (synthetic)`,
  // The first 5 are from 2023, the rest from 2019, so a "From year" filter shrinks the list.
  year: i < 5 ? 2023 : 2019,
  abstract: `Asthma readmission was studied in ${100 + i} patients.`,
  type: i % 2 === 0 ? "Randomized Controlled Trial" : "Review",
}));

function efetchXml(): string {
  const items = PAPERS.map(
    (p) => `<PubmedArticle><MedlineCitation><PMID Version="1">${p.pmid}</PMID><Article>
<Journal><JournalIssue><PubDate><Year>${p.year}</Year></PubDate></JournalIssue><Title>Journal of Invented Medicine</Title></Journal>
<ArticleTitle>${p.title}</ArticleTitle>
<Abstract><AbstractText>${p.abstract}</AbstractText></Abstract>
<PublicationTypeList><PublicationType>${p.type}</PublicationType></PublicationTypeList>
</Article></MedlineCitation></PubmedArticle>`,
  ).join("");
  return `<PubmedArticleSet>${items}</PubmedArticleSet>`;
}

/** Fakes PubMed and iCite, and records every outside request. */
async function fakeServices(page: Page) {
  const outside: string[] = [];
  const cors = { "access-control-allow-origin": "*" };
  await page.route("**/*", async (route) => {
    const url = route.request().url();
    const u = new URL(url);
    if (/^(data|blob|about):/.test(url) || u.hostname === "127.0.0.1") return route.continue();
    outside.push(url);
    if (u.pathname.endsWith("/esearch.fcgi")) {
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        headers: cors,
        body: JSON.stringify({ esearchresult: { count: String(COUNT), idlist: PAPERS.map((p) => p.pmid), querytranslation: "asthma" } }),
      });
    }
    if (u.pathname.endsWith("/efetch.fcgi")) {
      return route.fulfill({ status: 200, contentType: "text/xml", headers: cors, body: efetchXml() });
    }
    if (u.origin === "https://icite.od.nih.gov") {
      return route.fulfill({ status: 200, contentType: "application/json", headers: cors, body: JSON.stringify({ data: [] }) });
    }
    return route.abort();
  });
  return { outside };
}

/** Runs the search and waits for the first page of cards. */
async function search(page: Page) {
  await page.goto("/papergraph-lite/");
  await page.getByLabel("Your question").fill("asthma readmission");
  await page.getByRole("button", { name: "Search PubMed" }).click();
  await expect(page.getByTestId("article-card")).toHaveCount(10);
}

test("AC8: 25 results show 10 at a time, and a filter change returns to page 1", async ({ page }) => {
  await fakeServices(page);
  await search(page);
  const top = page.getByRole("navigation", { name: "Result pages, top" });
  const bottom = page.getByRole("navigation", { name: "Result pages, bottom" });
  await expect(top).toContainText("Showing 1–10 of 25");
  await expect(bottom).toContainText("Page 1 of 3");
  await expect(page.getByTestId("table-row")).toHaveCount(10);

  await top.getByRole("button", { name: "Next", exact: true }).click();
  await expect(top).toContainText("Showing 11–20 of 25");
  await expect(page.getByTestId("article-card").first()).toHaveAttribute("data-pmid", "90000011");

  // Review I2: paging from the bottom pager brings the top pager into view and moves focus there.
  await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" }));
  await bottom.getByRole("button", { name: "Next", exact: true }).click();
  await expect(top).toContainText("Showing 21–25 of 25");
  await expect(top).toBeFocused();
  await expect(top).not.toHaveCSS("box-shadow", "none"); // S30-F1: the ring is drawn, so Tailwind emitted data-moved:ring-3
  await expect(top).toBeInViewport();
  await expect(bottom.getByRole("button", { name: "Next", exact: true })).toBeDisabled(); // last page: focus is not stuck on it
  await top.getByRole("button", { name: "Previous", exact: true }).click();
  await expect(top).toContainText("Showing 11–20 of 25");
  await expect(top).toHaveCSS("box-shadow", "none"); // review 2a: focus left the nav, so the ring is gone

  await page.getByLabel("From year").fill("2023");
  await expect(top).toHaveCount(0); // 5 papers: one page, no pager
  await expect(page.getByTestId("article-card")).toHaveCount(5);
  await page.getByLabel("From year").fill("");
  await expect(top).toContainText("Showing 1–10 of 25");
});

// SPEC-030 D6 (S5; AC11): floating scroll buttons.
test("AC11: scroll buttons appear, work by keyboard, and don't cover the bottom pager at any width", async ({ page }) => {
  await fakeServices(page);
  await search(page);
  const toTop = page.getByRole("button", { name: "Back to top" });
  const toBottom = page.getByRole("button", { name: "Go to bottom" });
  const pager = page.getByRole("navigation", { name: "Result pages, bottom" });
  const scrollY = () => page.evaluate(() => window.scrollY);

  await expect(toTop).toHaveCount(0); // hidden at the top
  await expect(toBottom).toBeVisible(); // the page grew with no scroll event, so this checks the size observer

  const overlaps = (a: { x: number; y: number; width: number; height: number }, b: typeof a) =>
    a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;

  // S5: at every screen width the buttons must not cover the bottom pager, both at the page end and with the pager
  // centred where the buttons sit.
  for (const width of [320, 768, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    for (const place of ["end", "centre"] as const) {
      if (place === "end") await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" }));
      else await pager.evaluate((el) => el.scrollIntoView({ block: "center" }));
      await expect(toTop).toBeVisible();
      // Review M3: measure what the visitor sees (the text and the buttons), not the full-width <nav> box.
      const parts = pager.locator(":scope > *");
      const partBoxes = [];
      for (let i = 0; i < (await parts.count()); i++) {
        const box = await parts.nth(i).boundingBox();
        expect(box).toBeTruthy();
        partBoxes.push(box!);
      }
      expect(partBoxes.length).toBeGreaterThan(0);
      for (const button of [toTop, toBottom]) {
        if ((await button.count()) === 0) continue; // Go to bottom is hidden near the end
        const b = await button.boundingBox();
        expect(b).toBeTruthy();
        for (const p of partBoxes) {
          expect(overlaps(b!, p), `${await button.getAttribute("aria-label")} overlaps the bottom pager at ${width}px (${place})`).toBe(false);
        }
      }
    }
  }
  await page.setViewportSize({ width: 1280, height: 800 });

  // By keyboard: Shift+Tab from "Go to bottom" lands on "Back to top" (the buttons are adjacent in tab order); Tab
  // then goes back to "Go to bottom". Enter on "Back to top" returns to the top.
  // Review M2: one window height down needs only a page taller than 3 window heights ("Go to bottom" shows until
  // scrollY + innerHeight reaches scrollHeight - innerHeight).
  await page.evaluate(() => window.scrollTo({ top: window.innerHeight, behavior: "instant" }));
  await expect(toTop).toBeVisible();
  await toBottom.focus();
  await page.keyboard.press("Shift+Tab");
  await expect(toTop).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(toBottom).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await expect(toTop).toBeFocused();
  await page.keyboard.press("Enter");
  await expect.poll(scrollY).toBe(0);

  await toBottom.click();
  await expect
    .poll(() => page.evaluate(() => Math.ceil(window.scrollY + window.innerHeight) >= document.documentElement.scrollHeight - 1))
    .toBe(true);
});

test("AC11: no scroll buttons on the admin page", async ({ page }) => {
  await page.goto("/papergraph-lite/admin/");
  await expect(page.getByRole("button", { name: "Back to top" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Go to bottom" })).toHaveCount(0);
});

test("AC12: an example fills the box, replaces typed text, and starts a search with its terms", async ({ page }) => {
  const { outside } = await fakeServices(page);
  await page.goto("/papergraph-lite/");
  const examples = page.getByRole("group", { name: "Try an example:" });
  await expect(examples.getByRole("button")).toHaveCount(3);

  await page.getByLabel("Your question").fill("something else");
  const example = "Does vitamin D supplementation reduce fracture risk in older adults?";
  await examples.getByRole("button", { name: example }).click();

  await expect(page.getByLabel("Your question")).toHaveValue(example);
  await expect(page.getByTestId("article-card")).toHaveCount(10);
  // The search was made with the example's terms, not the typed text.
  const searches = outside.filter((u) => new URL(u).pathname.endsWith("/esearch.fcgi")).map((u) => decodeURIComponent(u));
  expect(searches.length).toBeGreaterThan(0);
  expect(searches.some((u) => /vitamin/i.test(u) && /fracture/i.test(u))).toBe(true);
  expect(searches.some((u) => /something else/i.test(u))).toBe(false);
  // Examples stay on the page after a search.
  await expect(examples.getByRole("button")).toHaveCount(3);
});
