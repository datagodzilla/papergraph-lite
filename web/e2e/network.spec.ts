import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { expect, test } from "@playwright/test";

test("the page blocks a request to an outside origin", async ({ page }) => {
  let reached = false;
  // Fake the outside service, so a missing block fails the test without touching the network.
  await page.route("https://example.org/**", (route) => {
    reached = true;
    return route.fulfill({ status: 200, body: "ok" });
  });
  await page.goto("/papergraph-lite/");
  const blocked = await page.evaluate(() =>
    fetch("https://example.org/").then(
      () => false,
      () => true,
    ),
  );
  expect(blocked).toBe(true);
  expect(reached).toBe(false);
});

test("the built files hold no keys or local model address", () => {
  const out = join(process.cwd(), "out");
  const files = readdirSync(out, { recursive: true, withFileTypes: true })
    .filter((e) => e.isFile())
    .map((e) => join(e.parentPath, e.name));
  expect(files.length).toBeGreaterThan(0);
  for (const f of files) {
    // Every file, whatever its type: search the raw bytes.
    const bytes = readFileSync(f);
    for (const needle of ["LANGSMITH", "NCBI_API_KEY", "lsv2_", "localhost:11434"]) {
      expect(bytes.includes(needle), `${needle} in ${f}`).toBe(false);
    }
  }
});
