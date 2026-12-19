import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { expect, test } from "@playwright/test";

test("the shell loads with its heading, question box and stylesheet, and no console errors", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.on("pageerror", (e) => errors.push(e.message));

  const stylesheets: number[] = [];
  page.on("response", (r) => r.url().endsWith(".css") && stylesheets.push(r.status()));

  await page.goto("/papergraph-lite/");
  await expect(page.getByRole("heading", { name: "PaperGraph Lite" })).toBeVisible();
  await expect(page.getByLabel("Your question")).toBeVisible();
  await expect(page.locator('link[rel="stylesheet"]').first()).toHaveAttribute(
    "href",
    /^\/papergraph-lite\/_next\/static\/.*\.css/,
  );
  expect(stylesheets.length).toBeGreaterThan(0);
  expect(stylesheets.every((s) => s === 200)).toBe(true);
  // Also catches a hydration problem, if moving the CSP tag caused one.
  expect(errors).toEqual([]);
});

test("loading the page requests nothing from outside the site", async ({ page, baseURL }) => {
  const own = new URL(baseURL!).origin;
  const outside: string[] = [];
  // Block and record outside requests, so a failure doesn't contact a real host.
  await page.route("**/*", (route) => {
    const url = route.request().url();
    if (/^(data|blob|about):/.test(url) || new URL(url).origin === own) return route.continue();
    outside.push(url);
    return route.abort();
  });
  await page.goto("/papergraph-lite/");
  await expect(page.getByRole("heading", { name: "PaperGraph Lite" })).toBeVisible();
  await page.waitForLoadState("networkidle");
  expect(outside).toEqual([]);
});

test("in every exported HTML file the CSP tag comes before anything that loads", () => {
  const out = join(process.cwd(), "out");
  const files = readdirSync(out, { recursive: true, withFileTypes: true })
    .filter((e) => e.isFile() && e.name.endsWith(".html"))
    .map((e) => join(e.parentPath, e.name));
  expect(files.length).toBeGreaterThan(0);
  const loaders = /<(link|script|style|img|iframe|object|embed|base|audio|video|source|input)[\s>/]/i;
  for (const f of files) {
    // Read from disk: the live DOM can change after hydration.
    const html = readFileSync(f, "utf8");
    const csp = html.search(/<meta\s[^>]*http-equiv="Content-Security-Policy"/i);
    expect(csp, `no CSP tag in ${f}`).toBeGreaterThan(-1);
    const firstLoader = html.search(loaders);
    expect(csp < firstLoader, `a resource comes before the CSP tag in ${f}`).toBe(true);
  }
});

// SPEC-036 AC4: the header (name, links, theme switch) and the hero (question box, button, examples, privacy notice).
test("the header and hero follow the classic theme design, and the switch changes the theme", async ({ page }) => {
  await page.goto("/papergraph-lite/");
  const header = page.getByRole("banner");
  await expect(header.getByRole("heading", { level: 1, name: "PaperGraph Lite" })).toBeVisible();
  await expect(header.getByRole("link", { name: "How it works", exact: true })).toHaveAttribute("href", "#how");
  await expect(header.getByRole("link", { name: "Privacy", exact: true })).toHaveAttribute("href", "#privacy");
  await expect(header.getByRole("link", { name: "Eval scores", exact: true })).toHaveAttribute("href", /\/admin\/$/);
  const theme = header.getByRole("group", { name: "Colour theme" });
  await expect(theme.getByRole("button")).toHaveText(["Light", "Dark"]);

  await expect(page.getByLabel("Your question")).toBeVisible();
  await expect(page.getByRole("button", { name: "Search PubMed" })).toBeVisible();
  await expect(page.getByRole("group", { name: "Try an example:" })).toBeVisible();
  await expect(page.locator("#privacy")).toContainText("Please don't enter patient information.");
  await expect(page.getByRole("list", { name: "How it works" })).toBeVisible();

  await theme.getByRole("button", { name: "Dark" }).click();
  await expect(page.locator("html")).toHaveClass(/(^|\s)dark(\s|$)/);
  await expect(theme.getByRole("button", { name: "Dark" })).toHaveAttribute("aria-pressed", "true");
  await theme.getByRole("button", { name: "Light" }).click();
  await expect(page.locator("html")).not.toHaveClass(/(^|\s)dark(\s|$)/);
});
