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


// The app's own alert. Next.js also renders an empty role="alert" route announcer outside <main> on every
// page, so an unscoped getByRole("alert") matches two elements and fails in strict mode (ISSUE-013).
const appAlert = (page: Page) => page.getByRole("main").getByRole("alert");

async function ask(page: Page, q: string) {
  await page.goto("/papergraph-lite/");
  await page.getByLabel("Your question").fill(q);
  await page.getByRole("button", { name: "Search PubMed" }).click();
}

test("AC9: a question with an MRN makes no outside request", async ({ page }) => {
  const f = await fakeServices(page);
  await ask(page, "asthma readmission for MRN 12345678");
  await expect(appAlert(page)).toContainText("Please remove patient details");
  await expect(appAlert(page)).not.toContainText("12345678");
  expect(f.outside).toEqual([]);
});

test("AC9: a question asking for patient advice makes no outside request", async ({ page }) => {
  const f = await fakeServices(page);
  await ask(page, "What dose should I give my patient?");
  await expect(appAlert(page)).toContainText("can't give treatment");
  expect(f.outside).toEqual([]);
});

test("a question with no topic asks for one and makes no outside request", async ({ page }) => {
  const f = await fakeServices(page);
  await ask(page, "what is the best of the");
  await expect(appAlert(page)).toContainText("Please add a topic");
  expect(f.outside).toEqual([]);
});

test("an edited query with patient details is stopped too", async ({ page }) => {
  const f = await fakeServices(page);
  await page.goto("/papergraph-lite/");
  await page.getByLabel("Your question").fill("asthma readmission");
  await page.getByRole("button", { name: "Search PubMed" }).click();
  await expect(page.getByTestId("article-card")).toHaveCount(3);
  // Wait for the iCite count first, so that request has landed before the baseline is read.
  await expect(page.getByTestId("article-card").first()).toContainText("Citations: 42");
  const before = f.outside.length;
  // The query block starts closed (Max, 2026-12-17), so open it before editing.
  await page.getByText("The PubMed query", { exact: true }).click();
  await page.getByLabel("Query sent to PubMed (you can edit it)").fill("asthma 123-45-6789");
  await page.getByRole("button", { name: "Search with this query" }).click();
  await expect(appAlert(page)).toContainText("Please remove patient details");
  expect(f.outside.length).toBe(before);
});
