// Test-only build for the MedCPT experiment (SPEC-025 D9): the real site plus NEXT_PUBLIC_TEST_MEDCPT=1, which shows
// the "Rank with MedCPT" switch that the public build leaves off. The ONNX runtime's files are copied into public/ort/
// for this build only, so the browser loads them from the site itself and not from a CDN (SPEC-025 D3, A1), then
// removed again. Only the WebGPU runtime is copied, since the CPU path is gone: the asyncify build
// (ort-wasm-simd-threaded.asyncify.*), which is what onnxruntime-web/webgpu loads. The build's own check
// (scripts/check-medcpt-output.mjs, run by `npm run build`) fails on any other variant (SPEC-027 D4 M8, Amendment A1). Moved to out-medcpt-eval/, which playwright.medcpt-live.config.ts serves. Run from web/ through
// `npm run build:medcpt-eval`. The result is never deployed: CI uploads only out/. Rebuild out/ with `npm run build`.
import { spawnSync } from "node:child_process";
import { cpSync, mkdirSync, readdirSync, renameSync, rmSync } from "node:fs";

const env = { ...process.env, NEXT_PUBLIC_TEST_MEDCPT: "1", NEXT_PUBLIC_BASE_PATH: process.env.NEXT_PUBLIC_BASE_PATH ?? "/papergraph-lite" };
const ORT_DIST = "node_modules/onnxruntime-web/dist";
const ORT_OUT = "public/ort";

// A stale .next could keep the earlier build's inlined value, so start clean.
rmSync(".next", { recursive: true, force: true });
rmSync("out", { recursive: true, force: true });
rmSync("out-medcpt-eval", { recursive: true, force: true });

mkdirSync(ORT_OUT, { recursive: true });
for (const f of readdirSync(ORT_DIST).filter((n) => /^ort-wasm-simd-threaded\.asyncify\.(mjs|wasm)$/.test(n))) {
  cpSync(`${ORT_DIST}/${f}`, `${ORT_OUT}/${f}`);
}

const r = spawnSync("npm", ["run", "build"], { stdio: "inherit", env, shell: process.platform === "win32" });
rmSync(ORT_OUT, { recursive: true, force: true }); // never left behind for the public build
if (r.status !== 0) process.exit(r.status ?? 1);
renameSync("out", "out-medcpt-eval");
// The normal build that follows must not reuse this build's cache.
rmSync(".next", { recursive: true, force: true });
console.log("MedCPT eval build moved to out-medcpt-eval/");
