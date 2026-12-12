// Post-build step (SPEC-027 D4 M8, Amendment A1): checks what a build left in its output folder for the MedCPT switch.
// Without the switch (every deployed build while SHOW_MEDCPT is false) the folder holds no MedCPT worker, no ONNX
// runtime file and no ort/ folder. With the switch (the MedCPT eval build, whose test-only flag main() reads) it holds
// only the WebGPU runtime files. transformers.js imports onnxruntime-web/webgpu, whose bundle loads the asyncify build,
// so those are ort/ort-wasm-simd-threaded.asyncify.{mjs,wasm} (plus the copy of the wasm the bundler puts in
// _next/static/media); every other ort-wasm* variant (jsep, jspi, plain) is a problem, since the CPU path is gone.
// Run from web/ as `node scripts/check-medcpt-output.mjs <outDir>`; `npm run build` runs it after csp-first, so it also
// runs, in switch mode, inside scripts/build-medcpt-eval.mjs. This file only reads the flag; tests/workflows.test.ts
// keeps build-medcpt-eval.mjs the one script that sets it.
import { existsSync, readdirSync, realpathSync } from "node:fs";
import { basename, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

/** The WebGPU runtime files the switch build must carry, relative to the output folder (Amendment A1). */
const ASYNCIFY_FILES = ["ort/ort-wasm-simd-threaded.asyncify.mjs", "ort/ort-wasm-simd-threaded.asyncify.wasm"];

/**
 * Lists every entry under `dir`, as paths relative to it with forward slashes. Anything that isn't a folder (a link
 * included) counts as a file, so a linked runtime file can't slip past the check.
 * @param {string} dir
 * @returns {{ path: string, isFile: boolean }[]}
 */
function entries(dir) {
  return readdirSync(dir, { recursive: true, withFileTypes: true }).map((e) => ({
    path: relative(dir, join(e.parentPath, e.name)).split(sep).join("/"),
    isFile: !e.isDirectory(),
  }));
}

/**
 * Returns the problems in a build's output folder; an empty list means it passes.
 * @param {string} outDir The build's output folder.
 * @param {{ withSwitch: boolean }} opts Whether this build shows the MedCPT switch.
 * @returns {string[]}
 */
export function medcptOutputProblems(outDir, opts) {
  const all = entries(outDir);
  const problems = [];
  if (!opts.withSwitch) {
    for (const e of all) {
      if (/medcpt\.worker/.test(e.path)) problems.push(`${e.path}: MedCPT worker in a build without the switch`);
      else if (e.isFile && basename(e.path).startsWith("ort-wasm")) {
        problems.push(`${e.path}: ONNX runtime file in a build without the switch`);
      }
    }
    if (existsSync(join(outDir, "ort"))) problems.push("ort/: ONNX runtime folder in a build without the switch");
    return problems;
  }
  for (const e of all) {
    const name = basename(e.path);
    if (e.isFile && name.startsWith("ort-wasm") && !name.includes(".asyncify.")) {
      problems.push(`${e.path}: not the WebGPU (asyncify) runtime; the switch build carries only asyncify files`);
    }
  }
  for (const f of ASYNCIFY_FILES) {
    if (!existsSync(join(outDir, f))) problems.push(`${f}: missing; the switch build needs the WebGPU runtime`);
  }
  return problems;
}

function main() {
  const arg = process.argv[2];
  if (!arg) {
    console.error("check-medcpt-output: usage: node scripts/check-medcpt-output.mjs <outDir>");
    process.exit(1);
  }
  const outDir = resolve(process.cwd(), arg);
  if (!existsSync(outDir)) {
    console.error(`check-medcpt-output: ${arg} not found; run next build first`);
    process.exit(1);
  }
  const withSwitch = process.env.NEXT_PUBLIC_TEST_MEDCPT === "1";
  const mode = withSwitch ? "switch build" : "public build";
  const problems = medcptOutputProblems(outDir, { withSwitch });
  if (problems.length) {
    console.error(`check-medcpt-output: FAIL (${mode})\n${problems.join("\n")}`);
    process.exit(1);
  }
  console.log(`check-medcpt-output: OK (${mode})`);
}

/**
 * Whether this file was started as the script (not imported). Both sides are compared as real paths, so a run through a
 * symlinked path still runs the check instead of exiting 0 without it (Task 7 review, Important 1).
 * @returns {boolean}
 */
function isEntry() {
  const arg = process.argv[1];
  if (!arg) return false;
  try {
    return realpathSync(arg) === realpathSync(fileURLToPath(import.meta.url));
  } catch {
    return false;
  }
}

if (isEntry()) main();
