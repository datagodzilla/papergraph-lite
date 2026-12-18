// SPEC-029 D9 to D16 (AC17, AC4, AC5, AC8). The /admin page, built from the committed eval files. Runs in both projects
// (metrics-off against out/, metrics-on against out-metrics-on/): the page reads the switch constants, not the test flag,
// so the "Off on the site" tags show in both. Copy here matches web/lib/admin/view.ts exactly.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { expect, test } from "@playwright/test";

const ADMIN = "/papergraph-lite/admin/";
const RESULTS = join(process.cwd(), "..", "eval", "results");

test("AC17: every score row shows a date and a commit cell", async ({ page }) => {
  await page.goto(ADMIN);
  const rows = page.getByTestId("admin-row");
  expect(await rows.count()).toBeGreaterThan(0);
  for (const row of await rows.all()) {
    await expect(row.locator('[data-cell="date"]')).toHaveText(/^\d{4}-\d{2}-\d{2}$/);
    // A short hash in a deploy build, "not committed" only in a local build with an untracked file.
    await expect(row.locator('[data-cell="commit"]')).toHaveText(/^([0-9a-f]{7,}|not committed)$/);
  }
});

// The committed files give every kind at least one row today (search, rank, metrics, answers), so the empty state can't
// show in this build. Its wiring ("Not run", never a 0) is asserted in tests/admin/view.test.ts. Here we assert the
// other half: no row shows a bare 0 as its score.
test("AC17: a kind with no results says Not run (view-model test) and no row shows 0 as a score", async ({ page }) => {
  await page.goto(ADMIN);
  for (const kind of ["search", "answers", "rank", "metrics"]) {
    const section = page.getByTestId(`admin-${kind}`);
    const rows = section.getByTestId("admin-row");
    if ((await rows.count()) === 0) {
      await expect(section).toContainText("Not run");
      continue;
    }
    for (const cell of await section.locator('[data-cell="score"]').allInnerTexts()) {
      expect(cell.trim()).not.toBe("0");
    }
  }
});

test("an incomplete search run says so far and its unrated count, with no Pass or Fail", async ({ page }) => {
  await page.goto(ADMIN);
  const row = page.getByTestId("admin-search").getByTestId("admin-row").filter({ hasText: "4 of 10 so far · 33 papers unrated" });
  await expect(row).toHaveCount(1);
  await expect(row.locator('[data-cell="date"]')).toHaveText("2026-12-11");
  await expect(row.locator('[data-cell="result"]')).toHaveText("Incomplete");
  await expect(row).not.toContainText(/Pass|Fail/);
});

// DECISION-SHOW-ANSWER-ON-20261217 turned the answer on (ISSUE-033), so its section lost the tag. MedCPT ranking and
// metric extraction stay off (SHOW_MEDCPT, SHOW_METRICS false); search has no switch.
test("switched-off kinds carry Off on the site, and the answer and search carry none", async ({ page }) => {
  await page.goto(ADMIN);
  for (const kind of ["rank", "metrics"]) {
    await expect(page.getByTestId(`admin-${kind}`).getByTestId("off-tag")).toContainText("Off on the site");
  }
  for (const kind of ["answers", "search"]) {
    await expect(page.getByTestId(`admin-${kind}`).getByTestId("off-tag")).toHaveCount(0);
  }
});

test("each section has a heading with its data-kind, in order", async ({ page }) => {
  await page.goto(ADMIN);
  const kinds = await page.locator("h2[data-kind]").evaluateAll((els) => els.map((e) => e.getAttribute("data-kind")));
  expect(kinds).toEqual(["search", "answers", "rank", "metrics", "checks", "deploys"]);
  await expect(page.getByTestId("build-line")).toContainText(/^This build: \S+, built \d{4}-\d{2}-\d{2} \d{2}:\d{2} UTC$/);
  await expect(page.getByTestId("public-notice")).toContainText("This page is public.");
});

test("the checks section says what this build is", async ({ page }) => {
  await page.goto(ADMIN);
  const checks = page.getByTestId("admin-checks");
  if (!process.env.GITHUB_ACTIONS) {
    // Built locally (GITHUB_ACTIONS unset): exactly the local variant, with no run link.
    await expect(checks).toContainText("Local build, not deployed");
    await expect(checks.locator('a[href*="/actions/runs/"]')).toHaveCount(0);
  } else {
    // In CI the build is one of the two CI variants, and both link the run that built it.
    await expect(checks).toContainText(
      /Not a deploy build|This page is deployed only if every check in the run that built it passes/,
    );
    await expect(checks.locator('a[href*="/actions/runs/"]')).toHaveCount(1);
  }
});

test("the page makes no outside request and shows the NCBI notice", async ({ page }) => {
  const own = new URL(test.info().project.use.baseURL as string).origin;
  const outside: string[] = [];
  page.on("request", (req) => {
    const u = req.url();
    if (/^(data|blob|about):/.test(u)) return;
    if (new URL(u).origin !== own) outside.push(u);
  });
  await page.goto(ADMIN);
  await page.waitForLoadState("networkidle");
  expect(outside).toEqual([]);
  await expect(page.getByTestId("data-notice")).toContainText("PubMed data courtesy of the U.S. National Library of Medicine");
});

test("the page carries the same content security policy as the search page", async ({ page }) => {
  await page.goto("/papergraph-lite/");
  const search = await page.locator('meta[http-equiv="Content-Security-Policy"]').getAttribute("content");
  expect(search).toBeTruthy();
  await page.goto(ADMIN);
  expect(await page.locator('meta[http-equiv="Content-Security-Policy"]').getAttribute("content")).toBe(search);
});

test("the search page links to the admin page", async ({ page }) => {
  await page.goto("/papergraph-lite/");
  await page.getByRole("link", { name: "Eval scores and deploys" }).click();
  await expect(page).toHaveURL(/\/papergraph-lite\/admin\/$/);
  await expect(page.getByRole("heading", { name: "PaperGraph Lite: admin" })).toBeVisible();
});

test("the page holds no PMID, question text or query", async ({ page }) => {
  const questions = (JSON.parse(readFileSync(join(process.cwd(), "..", "eval", "questions.json"), "utf8")) as { question: string }[]).map(
    (q) => q.question,
  );
  const pmids = new Set<string>();
  for (const name of readdirSync(RESULTS).filter((n) => n.startsWith("score-search-"))) {
    for (const m of readFileSync(join(RESULTS, name), "utf8").matchAll(/\b\d{7,8}\b/g)) pmids.add(m[0]);
  }
  expect(questions.length).toBeGreaterThan(0);
  expect(pmids.size).toBeGreaterThan(0);

  await page.goto(ADMIN);
  const text = await page.locator("body").innerText();
  for (const q of questions) expect(text).not.toContain(q);
  const tokens = text.match(/\b\d{7,8}\b/g) ?? [];
  expect(tokens.filter((t) => pmids.has(t))).toEqual([]);
});
