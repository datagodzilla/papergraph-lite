// Test-only build for the browser tests (SPEC-011 AC6): the site with the metrics switch turned on by
// NEXT_PUBLIC_TEST_SHOW_METRICS=1, moved to out-metrics-on/ so the normal build can use out/ afterwards. Metrics now come
// from the browser model's labels (SPEC-031 D4), so this build also uses the scripted model (NEXT_PUBLIC_TEST_FAKE_MODEL=1,
// which also gives the browser test a way to load it) and sets the labelling budget through its test flag
// (NEXT_PUBLIC_TEST_METRIC_LABEL_TIMEOUT_S=120); METRIC_LABEL_TIMEOUT_S itself stays null.
// Run from web/ through `npm run build:metrics-on` (or `npm run build:e2e`, which then makes the normal build too).
// The result is never deployed: CI uploads only out/.
import { spawnSync } from "node:child_process";
import { rmSync, renameSync } from "node:fs";

const env = {
  ...process.env,
  NEXT_PUBLIC_TEST_SHOW_METRICS: "1",
  NEXT_PUBLIC_TEST_FAKE_MODEL: "1",
  NEXT_PUBLIC_TEST_METRIC_LABEL_TIMEOUT_S: "120",
  NEXT_PUBLIC_BASE_PATH: process.env.NEXT_PUBLIC_BASE_PATH ?? "/papergraph-lite",
};

// A stale .next could keep the earlier build's inlined value, so start clean.
rmSync(".next", { recursive: true, force: true });
rmSync("out", { recursive: true, force: true });
rmSync("out-metrics-on", { recursive: true, force: true });

const r = spawnSync("npm", ["run", "build"], { stdio: "inherit", env, shell: process.platform === "win32" });
if (r.status !== 0) process.exit(r.status ?? 1);
renameSync("out", "out-metrics-on");
// The normal build that follows must not reuse this build's cache.
rmSync(".next", { recursive: true, force: true });
console.log("metrics-on build moved to out-metrics-on/");
