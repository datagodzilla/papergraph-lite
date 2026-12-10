// Test-only build for the answer screen's browser tests (SPEC-001 AC13): the site with the scripted answer model,
// switched on by NEXT_PUBLIC_TEST_FAKE_MODEL=1 (and the answer shown, NEXT_PUBLIC_TEST_SHOW_ANSWER=1, SPEC-019 D4), moved to out-fake-model/ so the normal build can use out/ afterwards.
// Run from web/ through `npm run build:fake-model` (or `npm run build:e2e`, which makes every build the tests need).
// The result is never deployed: CI uploads only out/.
import { spawnSync } from "node:child_process";
import { rmSync, renameSync } from "node:fs";

const env = { ...process.env, NEXT_PUBLIC_TEST_FAKE_MODEL: "1", NEXT_PUBLIC_TEST_SHOW_ANSWER: "1", NEXT_PUBLIC_BASE_PATH: process.env.NEXT_PUBLIC_BASE_PATH ?? "/papergraph-lite" };

// A stale .next could keep the earlier build's inlined value, so start clean.
rmSync(".next", { recursive: true, force: true });
rmSync("out", { recursive: true, force: true });
rmSync("out-fake-model", { recursive: true, force: true });

const r = spawnSync("npm", ["run", "build"], { stdio: "inherit", env, shell: process.platform === "win32" });
if (r.status !== 0) process.exit(r.status ?? 1);
renameSync("out", "out-fake-model");
// The normal build that follows must not reuse this build's cache.
rmSync(".next", { recursive: true, force: true });
console.log("fake-model build moved to out-fake-model/");
