import { defineConfig } from "@playwright/test";

// Config for e2e/model-trial.spec.ts only (T-020). The shared playwright.config.ts has two webServer entries that
// serve out/ and out-metrics-on/ and two projects that would each run the spec; the trial needs neither.
// Run: MODEL_TRIAL=1 MODEL_TRIAL_IDS=<ids> npx playwright test -c playwright.model-trial.config.ts e2e/model-trial.spec.ts
// One stamp for the whole run, set in the main process. A worker that Playwright restarts after a failed test
// inherits it, so the results of every model go to the same file.
process.env.MODEL_TRIAL_STARTED ??= new Date().toISOString();

export default defineConfig({
  testDir: "./e2e",
  testMatch: /model-trial\.spec\.ts/,
  workers: 1,
  fullyParallel: false,
  retries: 0,
  reporter: "list",
  timeout: 55 * 60_000, // per test, one test per model: a cold download (30 min deadline), then up to 6 questions at 2.5 min (see record.ts)
  projects: [{ name: "model-trial" }], // the spec launches Chrome itself, on one shared profile (the model cache)
});
