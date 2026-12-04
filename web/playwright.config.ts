import { defineConfig, devices } from "@playwright/test";

const PORT_OFF = Number(process.env.PORT ?? 3100);
const PORT_ON = Number(process.env.PORT_ON ?? PORT_OFF + 1);
const urlOff = `http://127.0.0.1:${PORT_OFF}`;
const urlOn = `http://127.0.0.1:${PORT_ON}`;

// Two builds, two projects (SPEC-011 AC6). Make both first, from web/:
//   NEXT_PUBLIC_BASE_PATH=/papergraph-lite npm run build:e2e
// That builds the metrics-on test site into out-metrics-on/, then the normal site into out/. Then `npm run e2e`.
//   metrics-off: the deployed build (out/). Every spec, but not the one metric-text test, plus e2e/metrics-off.spec.ts.
//   metrics-on:  the test-only build (out-metrics-on/). Every existing spec unchanged; the metrics-off spec is not run.
export default defineConfig({
  testDir: "./e2e",
  timeout: 30_000,
  fullyParallel: true,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  use: {
    trace: "on-first-retry",
    colorScheme: "light",
  },
  projects: [
    {
      name: "metrics-off",
      use: { ...devices["Desktop Chrome"], baseURL: urlOff },
      // The one test that reads the card's metric text. Left out by title here, never edited or skipped in its file.
      grepInvert: /missing values, retracted marks, counts and PubMed links/,
    },
    {
      name: "metrics-on",
      use: { ...devices["Desktop Chrome"], baseURL: urlOn },
      testIgnore: /metrics-off\.spec\.ts/,
    },
  ],
  webServer: [
    {
      command: `node scripts/serve-static.mjs`,
      url: `${urlOff}/papergraph-lite/`,
      reuseExistingServer: !process.env.CI,
      env: { PORT: String(PORT_OFF), SERVE_DIR: "out" },
      timeout: 30_000,
    },
    {
      command: `node scripts/serve-static.mjs`,
      url: `${urlOn}/papergraph-lite/`,
      reuseExistingServer: !process.env.CI,
      env: { PORT: String(PORT_ON), SERVE_DIR: "out-metrics-on" },
      timeout: 30_000,
    },
  ],
});
