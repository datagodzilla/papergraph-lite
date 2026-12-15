import { defineConfig, devices } from "@playwright/test";

const PORT_OFF = Number(process.env.PORT ?? 3100);
const PORT_ON = Number(process.env.PORT_ON ?? PORT_OFF + 1);
const urlOff = `http://127.0.0.1:${PORT_OFF}`;
const urlOn = `http://127.0.0.1:${PORT_ON}`;
const PORT_FAKE = Number(process.env.PORT_FAKE ?? PORT_OFF + 2);
const urlFake = `http://127.0.0.1:${PORT_FAKE}`;

// answer.spec.ts runs only in fake-model; the live specs (answers-live, model-trial, medcpt-live/copy-and-run, metrics-live/run) have their own configs and must
// never run here, where two projects would run each on one Chrome profile.
const LIVE_AND_ANSWER_SPECS = /(^|\/)(answer|answers-live|model-trial|copy-and-run)\.spec\.ts$|(^|\/)metrics-live\/run\.spec\.ts$/;

// Two builds, two projects (SPEC-011 AC6). Make both first, from web/:
//   NEXT_PUBLIC_BASE_PATH=/papergraph-lite npm run build:e2e
// That builds the metrics-on test site into out-metrics-on/, the scripted-model site into out-fake-model/ (only
// e2e/answer.spec.ts runs on it), then the normal site into out/. Then `npm run e2e`.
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
      testIgnore: LIVE_AND_ANSWER_SPECS,
    },
    {
      name: "metrics-on",
      use: { ...devices["Desktop Chrome"], baseURL: urlOn },
      testIgnore: [/metrics-off\.spec\.ts/, /privacy-requests\.spec\.ts/, LIVE_AND_ANSWER_SPECS],
    },
    {
      // The answer screen (T-022): the test-only build with the scripted answer model, out-fake-model/.
      name: "fake-model",
      use: { ...devices["Desktop Chrome"], baseURL: urlFake },
      testMatch: /answer\.spec\.ts/,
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
    {
      command: `node scripts/serve-static.mjs`,
      url: `${urlFake}/papergraph-lite/`,
      reuseExistingServer: !process.env.CI,
      env: { PORT: String(PORT_FAKE), SERVE_DIR: "out-fake-model" },
      timeout: 30_000,
    },
  ],
});
