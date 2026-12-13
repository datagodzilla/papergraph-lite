// T-022, SPEC-001 AC13 (R12, R15), SPEC-015 AC2. Runs only in the fake-model project, against out-fake-model/: the
// site with the scripted answer model, so nothing is downloaded. Every outside service is routed, none is real.
import { expect, test, type Page } from "@playwright/test";

const PAPERS = [
  {
    pmid: "90000001",
    title: "Asthma readmission model A (synthetic)",
    abstract: "Asthma readmission was studied in 1200 patients. AUC was 0.71.",
    type: "Randomized Controlled Trial",
  },
  { pmid: "90000002", title: "Asthma readmission review B (synthetic)", abstract: "A narrative asthma overview.", type: "Review" },
];

const MODEL_ORIGINS = ["huggingface.co", "raw.githubusercontent.com", "cdn.hf.co"];

function efetchXml(): string {
  const items = PAPERS.map(
    (p) => `<PubmedArticle><MedlineCitation><PMID Version="1">${p.pmid}</PMID><Article>
<Journal><JournalIssue><PubDate><Year>2021</Year></PubDate></JournalIssue><Title>Journal of Invented Medicine</Title></Journal>
<ArticleTitle>${p.title}</ArticleTitle>
<Abstract><AbstractText>${p.abstract}</AbstractText></Abstract>
<PublicationTypeList><PublicationType>${p.type}</PublicationType></PublicationTypeList>
</Article></MedlineCitation></PubmedArticle>`,
  ).join("");
  return `<PubmedArticleSet>${items}</PubmedArticleSet>`;
}

/** Fakes PubMed and iCite, and records every outside request so a test can look for model downloads. */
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
        body: JSON.stringify({ esearchresult: { count: String(PAPERS.length), idlist: PAPERS.map((p) => p.pmid), querytranslation: "asthma" } }),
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

async function search(page: Page) {
  await page.goto("/papergraph-lite/");
  await page.getByLabel("Your question").fill("asthma readmission");
  await page.getByRole("button", { name: "Search PubMed" }).click();
  await expect(page.getByTestId("article-card")).toHaveCount(2);
}

const ANSWER_BUTTON = /Write a short answer \(downloads about 1800 MB\)/;

test("AC13: nothing is requested from a model origin before the click; then the answer and its label appear and the results stay", async ({ page }) => {
  // The scripted-model build has no WebGPU requirement only if the browser reports it; give the page a stub.
  await page.addInitScript(() => Object.defineProperty(navigator, "gpu", { value: {}, configurable: true }));
  const { outside } = await fakeServices(page);
  await search(page);
  await expect(page.getByRole("button", { name: ANSWER_BUTTON })).toBeEnabled();
  await expect(page.getByText("Built with Llama").first()).toBeVisible();
  expect(outside.filter((u) => MODEL_ORIGINS.some((o) => u.includes(o)))).toEqual([]);

  await page.getByRole("button", { name: ANSWER_BUTTON }).click();
  const answer = page.getByTestId("answer");
  await expect(answer).toBeVisible();
  await expect(answer).toContainText("Sentences picked by a small AI model and quoted word for word from the abstracts. No person has reviewed the choice.");
  // SPEC-030 D3 (AC5): the code-written summary, with its label, above the answer label.
  await expect(answer).toContainText("Summary written by code from the scores in the quoted sentences, not by the AI model.");
  await expect(answer).toContainText("The model quoted 1 sentence from 1 of the 2 papers listed.");
  await expect(page.getByTestId("article-card")).toHaveCount(2);
  expect(outside.filter((u) => MODEL_ORIGINS.some((o) => u.includes(o)))).toEqual([]);

  // Each citation opens its sentence: the link's target exists on the page.
  const href = await answer.getByRole("link").first().getAttribute("href");
  expect(href).toMatch(/^#s-/);
  await expect(page.locator(`[id="${href!.slice(1)}"]`)).toHaveCount(1);
});

test("a new search while the answer is being written removes the old answer", async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, "gpu", { value: {}, configurable: true }));
  await fakeServices(page);
  await search(page);
  await page.getByRole("button", { name: ANSWER_BUTTON }).click();
  await expect(page.getByRole("status").filter({ hasText: /Downloading|Writing|Working/ })).toBeVisible();
  await page.getByRole("button", { name: "Search PubMed" }).click(); // while the model is still "writing"
  await expect(page.getByTestId("article-card")).toHaveCount(2);
  await page.waitForTimeout(2500); // longer than the scripted model takes
  await expect(page.getByTestId("answer")).toHaveCount(0);
  await expect(page.getByRole("button", { name: ANSWER_BUTTON })).toBeEnabled();
});

test("without WebGPU the answer button is disabled and the results stay", async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, "gpu", { value: undefined, configurable: true }));
  await fakeServices(page);
  await search(page);
  await expect(page.getByRole("button", { name: ANSWER_BUTTON })).toBeDisabled();
  await expect(page.getByText(/no WebGPU/)).toBeVisible();
  await expect(page.getByTestId("article-card")).toHaveCount(2);
});

test("SPEC-015 AC2: the page's script-src allows WebAssembly compiling and not eval", async ({ page }) => {
  await page.goto("/papergraph-lite/");
  const csp = await page.locator('meta[http-equiv="Content-Security-Policy"]').getAttribute("content");
  const scriptSrc = csp!.split(";").map((d) => d.trim()).find((d) => d.startsWith("script-src"))!;
  expect(scriptSrc).toContain("'wasm-unsafe-eval'");
  expect(scriptSrc).not.toContain("'unsafe-eval'");
});
