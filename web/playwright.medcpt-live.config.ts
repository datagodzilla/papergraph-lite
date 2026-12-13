import { existsSync } from "node:fs";
import { defineConfig } from "@playwright/test";

// Config for e2e/medcpt-live/copy-and-run.spec.ts only (M3 Task 4, SPEC-025 D3, D7). It serves the MedCPT eval build
// (out-medcpt-eval/, base path /papergraph-lite, the switch shown by NEXT_PUBLIC_TEST_MEDCPT=1) with its content
// security policy. MedCPT runs on WebGPU, so the spec opens headed Chrome in MedCPT's own persistent profile (not shared; MEDCPT_PROFILE_DIR); set MEDCPT_COLD=1 to
// delete that profile first, so hosts are measured with a cold cache.
// From web/:   npm run build:medcpt-eval && npx playwright test -c playwright.medcpt-live.config.ts
// Never from CI or a script: it downloads the MedCPT model and calls live PubMed.
const PORT = Number(process.env.MEDCPT_PORT ?? 47833);
const SERVE_DIR = "out-medcpt-eval";
// The spec runs only under this config (the default config ignores it by name as well).
process.env.MEDCPT_LIVE = "1";
process.env.MEDCPT_SITE = `http://127.0.0.1:${PORT}/papergraph-lite/`;
if (!existsSync(SERVE_DIR)) throw new Error(`${SERVE_DIR}/ is missing: run npm run build:medcpt-eval first`);

export default defineConfig({
  testDir: "./e2e/medcpt-live",
  testMatch: /copy-and-run\.spec\.ts/,
  workers: 1,
  fullyParallel: false,
  retries: 0,
  reporter: "list",
  timeout: 60 * 60_000, // one test: the copy check (with the cold model download), then the 10 questions
  projects: [{ name: "medcpt-live" }], // the spec launches Chrome itself
  webServer: {
    command: "node scripts/serve-static.mjs",
    url: process.env.MEDCPT_SITE,
    // A server left on this port could be serving another build; start a fresh one.
    reuseExistingServer: false,
    env: { PORT: String(PORT), SERVE_DIR },
    timeout: 30_000,
  },
});
