// SPEC-029 D17, AC9: the privacy notice names every host the search page contacts. Runs only in the metrics-off
// Playwright project, against out/, the deployed build. The fake services are the smallest copy of metrics-off.spec.ts.
import { expect, test, type Page } from "@playwright/test";
import { ALLOWED_ORIGINS } from "../lib/config";

const SEARCH_HOSTS = ["eutils.ncbi.nlm.nih.gov", "icite.od.nih.gov"];
const CORS = { "access-control-allow-origin": "*" };

const EFETCH_XML = `<PubmedArticleSet><PubmedArticle><MedlineCitation><PMID Version="1">90000001</PMID><Article>
<Journal><JournalIssue><PubDate><Year>2021</Year></PubDate></JournalIssue><Title>Journal of Invented Medicine</Title></Journal>
<ArticleTitle>Asthma readmission model A (synthetic)</ArticleTitle>
<Abstract><AbstractText>Asthma readmission was studied in 1200 patients. AUC was 0.71 (95% CI 0.69-0.73).</AbstractText></Abstract>
<PublicationTypeList><PublicationType>Randomized Controlled Trial</PublicationType></PublicationTypeList>
</Article></MedlineCitation></PubmedArticle></PubmedArticleSet>`;

/** Fakes PubMed and iCite, and returns the hostname of every request that leaves the test server. */
async function fakeServices(page: Page, ownOrigin: string): Promise<string[]> {
  const hosts: string[] = [];
  await page.route("**/*", async (route) => {
    const url = route.request().url();
    if (/^(data|blob|about):/.test(url)) return route.continue();
    const u = new URL(url);
    if (u.origin === ownOrigin) return route.continue();
    hosts.push(u.hostname);
    if (u.pathname.endsWith("/esearch.fcgi")) {
      const body = { esearchresult: { count: "1", idlist: ["90000001"], querytranslation: "asthma[All Fields]" } };
      return route.fulfill({ status: 200, contentType: "application/json", headers: CORS, body: JSON.stringify(body) });
    }
    if (u.pathname.endsWith("/efetch.fcgi")) {
      return route.fulfill({ status: 200, contentType: "text/xml", headers: CORS, body: EFETCH_XML });
    }
    if (u.hostname === "icite.od.nih.gov") {
      const body = { data: [{ pmid: 90000001, citation_count: 42 }] };
      return route.fulfill({ status: 200, contentType: "application/json", headers: CORS, body: JSON.stringify(body) });
    }
    return route.abort();
  });
  return hosts;
}

async function searchOnce(page: Page): Promise<void> {
  await page.goto("/papergraph-lite/");
  await page.getByLabel("Your question").fill("asthma readmission");
  await page.getByRole("button", { name: "Search PubMed" }).click();
  await expect(page.getByTestId("article-card")).toHaveCount(1);
  // Cards render before iCite answers (citations stay pending), so wait for the faked count: iCite was contacted.
  await expect(page.getByTestId("article-card")).toContainText("Citations: 42");
  // Then give any other late request a moment to land before the hosts are read.
  await page.waitForTimeout(500);
}

test("the search page contacts exactly the two search hosts, each named in the notice", async ({ page }) => {
  const own = new URL(test.info().project.use.baseURL as string).origin;
  const hosts = await fakeServices(page, own);
  await searchOnce(page);

  expect(new Set(hosts)).toEqual(new Set(SEARCH_HOSTS));
  const notice = page.locator("#question-note");
  await expect(notice).toContainText("PubMed (NCBI)");
  await expect(notice).toContainText("NIH iCite");
});

// DECISION-SHOW-ANSWER-ON-20261217: the deployed build shows the answer, which stays opt-in (SPEC-002 D4). Until the
// visitor clicks "Write a short answer", no model host is contacted, and the notice already names them.
test("before the answer button is clicked, no model host is contacted and the notice names them", async ({ page }) => {
  const own = new URL(test.info().project.use.baseURL as string).origin;
  const hosts = await fakeServices(page, own);
  await searchOnce(page);
  await expect(page.getByRole("button", { name: /Write a short answer/ })).toHaveCount(1);
  await expect(page.locator("#question-note")).toContainText("Hugging Face");

  const modelHosts = ALLOWED_ORIGINS.map((o) => new URL(o).hostname).filter((h) => !SEARCH_HOSTS.includes(h));
  expect(modelHosts.length).toBeGreaterThan(0);
  expect(hosts.filter((h) => modelHosts.includes(h))).toEqual([]);
});
