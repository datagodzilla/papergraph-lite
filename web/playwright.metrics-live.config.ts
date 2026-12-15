import { existsSync } from "node:fs";
import { defineConfig } from "@playwright/test";

// Config for e2e/metrics-live/run.spec.ts only (M5 Task 6, SPEC-031 D7). It serves the metrics eval build
// (out-metrics-eval/, base path /papergraph-lite, the eval hook registered by NEXT_PUBLIC_TEST_METRICS_EVAL=1) with its
// content security policy. The model runs on WebGPU, so the spec opens headed Chrome in its own persistent profile
// (METRICS_PROFILE_DIR); set METRICS_COLD=1 to delete that profile first, so the model downloads again.
//   METRICS_SET=dev1|dev2|dev3|test4   which labelled set to run (test4 also needs METRICS_GATE_RUN=1, SPEC-031 D6)
// From web/:   npm run build:metrics-eval && METRICS_SET=dev1 npx playwright test -c playwright.metrics-live.config.ts
// Then score:  npm run score:metrics -- --found ../eval/results/metrics-found-dev1-<stamp>.json --labels ../eval/metric_labels.json
// Never from CI or a script: it downloads the model and calls live PubMed.
const PORT = Number(process.env.METRICS_PORT ?? 47834);
const SERVE_DIR = "out-metrics-eval";
// The spec runs only under this config (the default config ignores it by name as well).
process.env.METRICS_LIVE = "1";
process.env.METRICS_SITE = `http://127.0.0.1:${PORT}/papergraph-lite/`;
if (!existsSync(SERVE_DIR)) throw new Error(`${SERVE_DIR}/ is missing: run npm run build:metrics-eval first`);

export default defineConfig({
  testDir: "./e2e/metrics-live",
  testMatch: /run\.spec\.ts/,
  workers: 1,
  fullyParallel: false,
  retries: 0,
  reporter: "list",
  timeout: 3 * 60 * 60_000, // one test: the cold model download, then one model call per labelled abstract
  projects: [{ name: "metrics-live" }], // the spec launches Chrome itself
  webServer: {
    command: "node scripts/serve-static.mjs",
    url: process.env.METRICS_SITE,
    // A server left on this port could be serving another build; start a fresh one.
    reuseExistingServer: false,
    env: { PORT: String(PORT), SERVE_DIR },
    timeout: 30_000,
  },
});
