import { existsSync } from "node:fs";
import { defineConfig } from "@playwright/test";
import { harnessPort } from "./e2e/model-trial/paths";

// Config for e2e/answers-live.spec.ts only (T-023). It serves the answer-eval build (out-answers-eval/, base path
// /papergraph-lite, answer shown by SPEC-019 D4) on the model trial's fixed port, so the page's origin is the one the
// model cache already belongs to (ISSUE-017).
// Build first, from web/:   npm run build:answers-eval
// Run:                      ANSWER_EVAL=1 npx playwright test -c playwright.answers-live.config.ts
// Then:                     npm run eval:answers
const PORT = harnessPort(process.env.MODEL_TRIAL_PORT);
// SPEC-017 D3: the eval serves the answer-eval build, so grounding hold-backs name their words.
const SERVE_DIR = "out-answers-eval";
if (process.env.ANSWER_EVAL === "1" && !existsSync(SERVE_DIR)) {
  throw new Error(`${SERVE_DIR}/ is missing: run NEXT_PUBLIC_BASE_PATH=/papergraph-lite npm run build:answers-eval first`);
}

export default defineConfig({
  testDir: "./e2e",
  testMatch: /answers-live\.spec\.ts/,
  workers: 1,
  fullyParallel: false,
  retries: 0,
  reporter: "list",
  timeout: 90 * 60_000, // one test for the 10 questions; each has its own deadline (see answers-live.spec.ts)
  projects: [{ name: "answers-live" }], // the spec launches Chrome itself, on the shared profile
  webServer: {
    command: "node scripts/serve-static.mjs",
    url: `http://127.0.0.1:${PORT}/papergraph-lite/`,
    reuseExistingServer: true,
    env: { PORT: String(PORT), SERVE_DIR },
    timeout: 30_000,
  },
});
