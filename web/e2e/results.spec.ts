import { expect, test, type Page } from "@playwright/test";

type Paper = { pmid: string; title: string; year?: number; abstract?: string; types?: string[]; extra?: string; mesh?: string };

const PAPERS: Paper[] = [
  {
    pmid: "90000001",
    title: "Asthma readmission model A (synthetic)",
    year: 2021,
    abstract: "Asthma readmission was studied in 1200 patients. AUC was 0.71 (95% CI 0.69-0.73).",
    types: ["Randomized Controlled Trial"],
    // SPEC-037: authors, issue, pages, a DOI and MeSH terms, all invented.
    extra: `<Pagination><MedlinePgn>45-67</MedlinePgn></Pagination><ELocationID EIdType="doi" ValidYN="Y">10.0000/synthetic.e2e</ELocationID>
<AuthorList><Author><LastName>Exampleton</LastName><Initials>AM</Initials></Author><Author><LastName>Placeholder</LastName><Initials>B</Initials></Author></AuthorList>`,
    mesh: `<MeshHeadingList><MeshHeading><DescriptorName UI="D00001" MajorTopicYN="Y">Asthma</DescriptorName></MeshHeading><MeshHeading><DescriptorName UI="D00002" MajorTopicYN="N">Humans</DescriptorName></MeshHeading></MeshHeadingList>`,
  },
  { pmid: "90000002", title: "Asthma readmission review B (synthetic)", year: 2023, abstract: "A narrative asthma overview.", types: ["Review"] },
  { pmid: "90000003", title: "RETRACTED asthma note C (synthetic)", year: 2019, types: ["Retracted Publication"] },
];

function efetchXml(papers: Paper[]): string {
  const items = papers
    .map(
      (p) => `<PubmedArticle><MedlineCitation><PMID Version="1">${p.pmid}</PMID><Article>
<Journal>${p.year ? `<JournalIssue><PubDate><Year>${p.year}</Year></PubDate></JournalIssue>` : ""}<Title>Journal of Invented Medicine</Title></Journal>
<ArticleTitle>${p.title}</ArticleTitle>
${p.abstract ? `<Abstract><AbstractText>${p.abstract}</AbstractText></Abstract>` : ""}${p.extra ?? ""}
<PublicationTypeList>${(p.types ?? []).map((t) => `<PublicationType>${t}</PublicationType>`).join("")}</PublicationTypeList>
</Article>${p.mesh ?? ""}</MedlineCitation></PubmedArticle>`,
    )
    .join("");
  return `<PubmedArticleSet>${items}</PubmedArticleSet>`;
}

type Fakes = {
  esearch?: (url: URL) => { body: unknown; delayMs?: number; status?: number };
  icite?: "ok" | "fail";
  counts?: Record<string, number>;
};

/** Fakes PubMed and iCite and records every request the page makes to an outside address. */
async function fakeServices(page: Page, fakes: Fakes = {}) {
  const outside: string[] = [];
  const esearchUrls: URL[] = [];
  await page.route("**/*", async (route) => {
    const u = new URL(route.request().url());
    if (/^(data|blob|about):/.test(route.request().url()) || u.hostname === "127.0.0.1") {
      return route.continue();
    }
    outside.push(route.request().url());
    if (u.pathname.endsWith("/esearch.fcgi")) {
      esearchUrls.push(u);
      const r = fakes.esearch?.(u) ?? {
        body: { esearchresult: { count: String(PAPERS.length), idlist: PAPERS.map((p) => p.pmid), querytranslation: "\"asthma\"[MeSH Terms] OR asthma[All Fields]" } },
      };
      if (r.delayMs) await new Promise((res) => setTimeout(res, r.delayMs));
      return route.fulfill({ status: r.status ?? 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify(r.body) });
    }
    if (u.pathname.endsWith("/efetch.fcgi")) {
      return route.fulfill({ status: 200, contentType: "text/xml", headers: { "access-control-allow-origin": "*" }, body: efetchXml(PAPERS) });
    }
    if (u.origin === "https://icite.od.nih.gov") {
      if (fakes.icite === "fail") return route.fulfill({ status: 500, headers: { "access-control-allow-origin": "*" }, body: "error" });
      const data = Object.entries(fakes.counts ?? { "90000001": 42, "90000002": 0 }).map(([pmid, n]) => ({ pmid: Number(pmid), citation_count: n }));
      return route.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify({ data }) });
    }
    return route.abort();
  });
  return { outside, esearchUrls };
}


// The app's own alert. Next.js also renders an empty role="alert" route announcer outside <main> on every
// page, so an unscoped getByRole("alert") matches two elements and fails in strict mode (ISSUE-013).
const appAlert = (page: Page) => page.getByRole("main").getByRole("alert");

async function search(page: Page, q = "asthma readmission") {
  await page.goto("/papergraph-lite/");
  await page.getByLabel("Your question").fill(q);
  await page.getByRole("button", { name: "Search PubMed" }).click();
}

test("AC8: cards and table show the same papers, and filters change both", async ({ page }) => {
  await fakeServices(page);
  await search(page);
  await expect(page.getByTestId("article-card")).toHaveCount(3);
  await expect(page.getByTestId("table-row")).toHaveCount(3);
  await expect(page.getByTestId("summary")).toContainText("PubMed order");

  await page.locator('input[data-type="Review"]').check();
  await expect(page.getByTestId("article-card")).toHaveCount(1);
  await expect(page.getByTestId("table-row")).toHaveCount(1);
  await expect(page.getByTestId("table-row")).toHaveAttribute("data-pmid", "90000002");
  await expect(page.getByTestId("article-card")).toHaveAttribute("data-pmid", "90000002");

  await page.locator('input[data-type="Review"]').uncheck();
  await page.getByLabel("From year").fill("2020");
  await expect(page.getByTestId("article-card")).toHaveCount(2);
  await expect(page.getByTestId("table-row")).toHaveCount(2);
});

test("SPEC-037 AC9: paper details on the card, and the year chart and narrow-down box in the sidebar", async ({ page }) => {
  await fakeServices(page);
  await search(page);
  const first = page.getByTestId("article-card").first();
  await expect(first.getByTestId("author-line")).toHaveText("Exampleton AM et al.");
  await expect(first).toContainText("2021:45-67");
  await expect(first.getByRole("link", { name: "doi: 10.0000/synthetic.e2e" })).toHaveAttribute("href", "https://doi.org/10.0000/synthetic.e2e");
  await expect(first.getByRole("region", { name: "MeSH terms" })).toBeVisible();
  await expect(first.getByTestId("mesh-term")).toHaveText(["Asthma*", "Humans"]);
  await expect(first).toContainText("* major topic");
  await expect(first.getByRole("button", { name: "Cite" })).toBeVisible();
  await first.getByRole("button", { name: "Cite" }).click();
  await expect(first.getByRole("region", { name: "Cite this paper" })).toContainText("Exampleton AM, Placeholder B.");
  await expect(first.getByRole("button", { name: "Copy PMID" })).toBeVisible();
  // A paper with no details: no author line, no DOI, no MeSH row.
  const second = page.getByTestId("article-card").nth(1);
  await expect(second.getByTestId("author-line")).toHaveCount(0);
  await expect(second.getByRole("region", { name: "MeSH terms" })).toHaveCount(0);

  const sidebar = page.getByRole("complementary", { name: "Filters" });
  await expect(sidebar.getByRole("region", { name: "Results by year" })).toContainText("Of the 3 papers loaded");
  await expect(sidebar.getByTestId("year-bar")).toHaveCount(5);
  await expect(sidebar.locator('input[type="checkbox"][data-type]')).toHaveCount(3);
  await sidebar.getByLabel("Hide retracted papers").check();
  await expect(page.getByTestId("article-card")).toHaveCount(2);
  await sidebar.getByRole("button", { name: "Clear filters" }).click();
  await expect(page.getByTestId("article-card")).toHaveCount(3);
});

test("missing values, retracted marks, counts and PubMed links", async ({ page }) => {
  await fakeServices(page);
  await search(page);
  const cards = page.getByTestId("article-card");
  // SPEC-031 D4: metrics come from the model's labels, so load the scripted model first (this build has no answer button).
  await page.waitForFunction(() => typeof (window as unknown as { __loadSharedModel?: unknown }).__loadSharedModel === "function");
  await page.evaluate(() => (window as unknown as { __loadSharedModel: () => Promise<void> }).__loadSharedModel());
  await expect(cards.first()).toContainText("Citations: 42");
  await expect(cards.nth(1)).toContainText("Citations: 0");
  await expect(cards.nth(2)).toContainText("Citations: Not available");
  await expect(cards.nth(1)).toContainText("Not stated in the abstract");
  await expect(cards.first()).toContainText("From the abstract");
  await expect(cards.nth(2)).toContainText("Retracted");
  await expect(page.getByRole("link", { name: "PubMed 90000001" })).toHaveAttribute(
    "href",
    "https://pubmed.ncbi.nlm.nih.gov/90000001/",
  );
});

test("if iCite fails, results stay and counts say Not available", async ({ page }) => {
  await fakeServices(page, { icite: "fail" });
  await search(page);
  await expect(page.getByTestId("article-card")).toHaveCount(3);
  await expect(page.getByTestId("article-card").first()).toContainText("Citations: Not available");
});

test("the sent query starts collapsed, opens with one click, and can be edited and sent exactly", async ({ page }) => {
  const f = await fakeServices(page);
  await search(page);
  const box = page.getByLabel("Query sent to PubMed (you can edit it)");
  // Max, 2026-12-17: the query block starts closed so the answer and papers come first.
  await expect(box).toBeHidden();
  await page.getByText("The PubMed query", { exact: true }).click();
  await expect(box).toBeVisible();
  await expect(box).toHaveValue("asthma readmission");
  await expect(page.getByTestId("article-card")).toHaveCount(3);
  // The fake count (3) is below MIN_RESULTS (10), so the first search tries both fixed queries.
  const before = f.esearchUrls.length;
  await box.fill("asthma[tiab] AND adults[tiab]");
  await page.getByRole("button", { name: "Search with this query" }).click();
  await expect(box).toHaveValue("asthma[tiab] AND adults[tiab]");
  await expect(page.getByTestId("article-card")).toHaveCount(3);
  // The edited query is one search, with no fallbacks, sent exactly as written.
  expect(f.esearchUrls).toHaveLength(before + 1);
  expect(f.esearchUrls.at(-1)?.searchParams.get("term")).toBe("asthma[tiab] AND adults[tiab]");
});

test("a slow first search cannot replace a faster second one", async ({ page }) => {
  await fakeServices(page, {
    esearch: (u) =>
      u.searchParams.get("term")?.includes("slowterm")
        ? { delayMs: 1500, body: { esearchresult: { count: "0", idlist: [], querytranslation: "" } } }
        : { body: { esearchresult: { count: "3", idlist: PAPERS.map((p) => p.pmid), querytranslation: "" } } },
  });
  await page.goto("/papergraph-lite/");
  const q = page.getByLabel("Your question");
  await q.fill("slowterm asthma");
  await page.getByRole("button", { name: "Search PubMed" }).click();
  await q.fill("asthma readmission");
  await page.getByRole("button", { name: "Search PubMed" }).click();
  await expect(page.getByTestId("article-card")).toHaveCount(3);
  await page.waitForTimeout(2000);
  await expect(page.getByTestId("article-card")).toHaveCount(3);
  await expect(page.getByText("PubMed found no papers")).toHaveCount(0);
});

test("no results, an error with retry, and the loading state", async ({ page }) => {
  let fail = true;
  await fakeServices(page, {
    esearch: () =>
      fail
        ? { status: 500, body: {} }
        : { delayMs: 600, body: { esearchresult: { count: "0", idlist: [], querytranslation: "" } } },
  });
  await search(page);
  await expect(appAlert(page)).toContainText("PubMed could not be reached");
  fail = false;
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByText("Searching PubMed")).toBeVisible();
  await expect(page.getByText("PubMed found no papers for this query")).toBeVisible();
});

test("keyboard: the form, filters and cards can be reached and used without a mouse", async ({ page }) => {
  const { esearchUrls } = await fakeServices(page);
  await page.goto("/papergraph-lite/");
  await page.getByLabel("Your question").focus();
  await page.keyboard.type("asthma readmission");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("article-card")).toHaveCount(3);
  // Tab from the question reached "Search PubMed", not an example (SPEC-030 review I1): the typed text was searched
  // and is still in the box.
  expect(esearchUrls.length).toBeGreaterThan(0);
  expect(esearchUrls.every((u) => /asthma/i.test(decodeURIComponent(u.search)))).toBe(true);
  await expect(page.getByLabel("Your question")).toHaveValue("asthma readmission");
  // Filter with the keyboard only: years are 2021, 2023 and 2019, so "From year" 2020 leaves 2 papers.
  const from = page.getByLabel("From year");
  await from.focus();
  await page.keyboard.type("2020");
  await expect(from).toHaveValue("2020");
  await expect(page.getByTestId("article-card")).toHaveCount(2);
  await expect(page.getByTestId("table-row")).toHaveCount(2);
  // Clear the year with the keyboard: all 3 papers come back.
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.press("Backspace");
  await expect(from).toHaveValue("");
  await expect(page.getByTestId("article-card")).toHaveCount(3);
  await expect(page.getByTestId("table-row")).toHaveCount(3);
  await page.getByText("Full abstract").first().focus();
  await page.keyboard.press("Enter");
  await expect(page.locator("details[open]")).toHaveCount(1);
});

test("at 375 px the page does not scroll sideways", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await fakeServices(page);
  await search(page);
  await expect(page.getByTestId("article-card")).toHaveCount(3);
  const wide = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
  expect(wide).toBe(false);
});

test("AC26: the search runs its graph with no tracing request or error", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const f = await fakeServices(page);
  await search(page);
  await expect(page.getByTestId("article-card")).toHaveCount(3);
  expect(errors).toEqual([]);
  expect(f.outside.some((u) => /smith\.langchain|langsmith/i.test(u))).toBe(false);
});

test("AC10: diagnostics keep timings and codes, never the question, the query or article text", async ({ page }) => {
  const MADE_UP = "zebraquokka";
  await fakeServices(page);
  await search(page, `asthma readmission ${MADE_UP}`);
  // 3 papers come back from the fake PubMed, so the saved run must say 3.
  await expect(page.getByTestId("article-card")).toHaveCount(3);
  const sentQuery = await page.locator("#sent-query").inputValue();
  expect(sentQuery).toContain(MADE_UP);

  // The run is saved once iCite has answered (a second step), so wait for the panel to show it.
  await page.getByText("Diagnostics (kept in this browser only)").click();
  await expect(page.getByTestId("diagnostics-run")).toHaveCount(1);
  await expect(page.getByTestId("diagnostics-run")).toContainText("3 papers");
  // The panel renders each step as "<name> <ms> ms (<code>)", for example "input_guard 3 ms (pass)".
  const expectedSteps: [string, string][] = [
    ["input_guard", "pass"],
    ["build_query", "ok"],
    ["search", "ok"],
    ["fetch", "ok"],
    ["rank", "ok"],
    ["extract", "ok"],
    ["icite", "ok"],
  ];
  for (const [name, code] of expectedSteps) {
    await expect(page.getByTestId("diagnostics-run")).toContainText(new RegExp(`${name} \\d+(\\.\\d+)? ms \\(${code}\\)`));
  }
  await expect(page.getByTestId("diagnostics-run")).toContainText("icite");

  const stored = await page.evaluate(() => JSON.stringify(Object.entries(localStorage)));
  const download = page.waitForEvent("download");
  await page.getByTestId("diagnostics").getByRole("button", { name: "Download" }).click();
  const file = await (await download).createReadStream();
  const chunks: Buffer[] = [];
  for await (const c of file) chunks.push(Buffer.from(c));
  const downloaded = Buffer.concat(chunks).toString("utf8");

  for (const text of [stored, downloaded]) {
    expect(text).not.toContain(MADE_UP);
    expect(text).not.toContain(sentQuery);
    expect(text).not.toContain("Asthma readmission was studied"); // abstract text
    expect(text).not.toContain("Journal of Invented Medicine");
    expect(text).not.toContain("90000001"); // PMIDs are not saved either
  }
  expect(JSON.parse(downloaded)).toHaveLength(1);

  await page.getByRole("button", { name: "Clear" }).click();
  await expect(page.getByTestId("diagnostics-empty")).toBeVisible();
  expect(await page.evaluate(() => JSON.stringify(Object.entries(localStorage)))).not.toContain("input_guard");
});

test("AC10: when storage is blocked the search still works and the panel stays empty", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, "localStorage", {
      get() {
        throw new DOMException("blocked", "SecurityError");
      },
    });
  });
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await fakeServices(page);
  await search(page);
  await expect(page.getByTestId("article-card")).toHaveCount(3);
  await page.getByText("Diagnostics (kept in this browser only)").click();
  await expect(page.getByTestId("diagnostics-empty")).toBeVisible();
  expect(errors).toEqual([]);
});
