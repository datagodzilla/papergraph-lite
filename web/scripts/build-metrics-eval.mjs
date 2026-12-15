// Test-only build for the live metric run (SPEC-031 D7, M5 Task 6): the real site plus NEXT_PUBLIC_TEST_METRICS_EVAL=1,
// which registers the window hook that labels given PMIDs' abstracts with the real WebLLM model. It does not set the
// scripted-model flag, so the page loads the real model. Moved to out-metrics-eval/, which
// playwright.metrics-live.config.ts serves. Run from web/ through `npm run build:metrics-eval`.
// The result is never deployed: CI uploads only out/. Rebuild out/ with `npm run build`.
import { spawnSync } from "node:child_process";
import { renameSync, rmSync } from "node:fs";

const env = { ...process.env, NEXT_PUBLIC_TEST_METRICS_EVAL: "1", NEXT_PUBLIC_BASE_PATH: process.env.NEXT_PUBLIC_BASE_PATH ?? "/papergraph-lite" };

// A stale .next could keep the earlier build's inlined value, so start clean.
rmSync(".next", { recursive: true, force: true });
rmSync("out", { recursive: true, force: true });
rmSync("out-metrics-eval", { recursive: true, force: true });

const r = spawnSync("npm", ["run", "build"], { stdio: "inherit", env, shell: process.platform === "win32" });
if (r.status !== 0) process.exit(r.status ?? 1);
renameSync("out", "out-metrics-eval");
// The normal build that follows must not reuse this build's cache.
rmSync(".next", { recursive: true, force: true });
console.log("Metrics eval build moved to out-metrics-eval/");
