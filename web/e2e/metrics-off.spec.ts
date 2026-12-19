// SPEC-011 AC3 and AC4: the deployed build (metrics off). Runs only in the metrics-off Playwright project, against out/.
// The fake-services setup below is a copy of results.spec.ts, so that file stays untouched.
import { expect, test, type Page } from "@playwright/test";

type Paper = { pmid: string; title: string; year?: number; abstract?: string; types?: string[] };

const PAPERS: Paper[] = [
  {
    pmid: "90000001",
    title: "Asthma readmission model A (synthetic)",
    year: 2021,
    abstract: "Asthma readmission was studied in 1200 patients. AUC was 0.71 (95% CI 0.69-0.73).",
    types: ["Randomized Controlled Trial"],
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
${p.abstract ? `<Abstract><AbstractText>${p.abstract}</AbstractText></Abstract>` : ""}
<PublicationTypeList>${(p.types ?? []).map((t) => `<PublicationType>${t}</PublicationType>`).join("")}</PublicationTypeList>
</Article></MedlineCitation></PubmedArticle>`,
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

async function search(page: Page, q = "asthma readmission") {
  await page.goto("/papergraph-lite/");
  await page.getByLabel("Your question").fill(q);
  await page.getByRole("button", { name: "Search PubMed" }).click();
}

test("AC3: no card has a Metrics section or says 'Not stated in the abstract'; the rest of the card stays", async ({ page }) => {
  await fakeServices(page);
  await search(page);
  const cards = page.getByTestId("article-card");
  await expect(cards).toHaveCount(3);
  await expect(page.getByRole("region", { name: "Metrics" })).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Metrics" })).toHaveCount(0);
  await expect(page.getByText("Not stated in the abstract")).toHaveCount(0);
  await expect(page.getByText("From the abstract")).toHaveCount(0);
  // Highlights, study type and the abstract are still there.
  await expect(cards.first().getByRole("heading", { name: "Best-matching sentences" })).toBeVisible();
  await expect(cards.first()).toContainText("Randomized controlled trial");
  await expect(cards.first().getByText("Full abstract")).toBeVisible();
});

test("AC4: the table's columns are exactly Rank, Title, Year, Study type and Citations", async ({ page }) => {
  await fakeServices(page);
  await search(page);
  await expect(page.getByTestId("table-row")).toHaveCount(3);
  const headers = await page.getByRole("columnheader").allInnerTexts();
  expect(headers.map((h) => h.trim())).toEqual(["Rank", "Title", "Year", "Study type", "Citations"]);
  await expect(page.getByText("Sample size")).toHaveCount(0);
});

test("AC4: cards, table and the study-type and year filters still agree", async ({ page }) => {
  await fakeServices(page);
  await search(page);
  await expect(page.getByTestId("article-card")).toHaveCount(3);
  await expect(page.getByTestId("table-row")).toHaveCount(3);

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

// results.spec.ts's "missing values, retracted marks, counts and PubMed links" test also checks the metric text, so the
// metrics-off project leaves it out. These are its other assertions, for this build.
test("citation counts, retracted marks and PubMed links still show", async ({ page }) => {
  await fakeServices(page);
  await search(page);
  const cards = page.getByTestId("article-card");
  await expect(cards.first()).toContainText("Citations: 42");
  await expect(cards.nth(1)).toContainText("Citations: 0");
  await expect(cards.nth(2)).toContainText("Citations: Not available");
  await expect(cards.nth(2)).toContainText("Retracted");
  await expect(page.getByRole("link", { name: "PubMed 90000001" })).toHaveAttribute(
    "href",
    "https://pubmed.ncbi.nlm.nih.gov/90000001/",
  );
});

// SPEC-019 AC3 as changed by DECISION-SHOW-ANSWER-ON-20261217: the M2 gate passed and the deployed build shows the
// opt-in answer panel, its button and the model notice. privacy-requests.spec.ts checks that no model host is
// contacted before the button is clicked.
test("SPEC-019 AC3: the deployed build shows the opt-in answer panel, its button and the model notice", async ({ page }) => {
  await fakeServices(page);
  await search(page);
  await expect(page.getByTestId("article-card")).toHaveCount(3);
  await expect(page.getByRole("region", { name: "Short answer" })).toHaveCount(1);
  await expect(page.getByRole("button", { name: /Write a short answer/ })).toHaveCount(1);
  await expect(page.getByText("Built with Llama").first()).toBeVisible();
});

// SPEC-031 AC4: the deployed build has no labelling budget (METRIC_LABEL_TIMEOUT_S is null), so no chip appears after a search.
test("the deployed build shows no metric chips after a search", async ({ page }) => {
  await fakeServices(page);
  await search(page);
  await expect(page.getByTestId("article-card")).toHaveCount(3);
  await expect(page.getByTestId("table-row")).toHaveCount(3);
  await expect(page.getByRole("region", { name: "Metrics" })).toHaveCount(0);
  await expect(page.getByText(/AUC 0\.71/)).toHaveCount(0);
  await expect(page.getByText(/Sample size/)).toHaveCount(0);
  await expect(page.getByText("From the abstract")).toHaveCount(0);
});
