// Test-only build for the live answer eval (SPEC-017 D3): the real site and model, plus NEXT_PUBLIC_ANSWER_EVAL_HOOK=1,
// which lets a grounding hold-back name the question words it failed on (data-held-back-words), and
// NEXT_PUBLIC_TEST_SHOW_ANSWER=1, which shows the answer panel that the public build leaves off (SPEC-019 D4). Moved to
// out-answers-eval/, which playwright.answers-live.config.ts serves. Run from web/ through `npm run build:answers-eval`.
// The result is never deployed: CI uploads only out/. Rebuild out/ with `npm run build` afterwards if you need it.
import { spawnSync } from "node:child_process";
import { rmSync, renameSync } from "node:fs";

const env = { ...process.env, NEXT_PUBLIC_ANSWER_EVAL_HOOK: "1", NEXT_PUBLIC_TEST_SHOW_ANSWER: "1", NEXT_PUBLIC_BASE_PATH: process.env.NEXT_PUBLIC_BASE_PATH ?? "/papergraph-lite" };

// A stale .next could keep the earlier build's inlined value, so start clean.
rmSync(".next", { recursive: true, force: true });
rmSync("out", { recursive: true, force: true });
rmSync("out-answers-eval", { recursive: true, force: true });

const r = spawnSync("npm", ["run", "build"], { stdio: "inherit", env, shell: process.platform === "win32" });
if (r.status !== 0) process.exit(r.status ?? 1);
renameSync("out", "out-answers-eval");
// The normal build that follows must not reuse this build's cache.
rmSync(".next", { recursive: true, force: true });
console.log("answer-eval build moved to out-answers-eval/");
