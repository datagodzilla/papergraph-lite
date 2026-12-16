// SPEC-027 D4 (M8) and Amendment A1: the build output is checked. With SHOW_MEDCPT = false the public out/ holds no
// MedCPT worker and no ONNX runtime files; a build with the switch holds only the WebGPU runtime files, which for the
// installed onnxruntime-web are the asyncify build (ort-wasm-simd-threaded.asyncify.*), the files ort.webgpu loads.
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";

import { medcptOutputProblems } from "../scripts/check-medcpt-output.mjs";

const WEB = path.resolve(__dirname, "..");
const read = (p: string) => readFileSync(path.resolve(WEB, p), "utf8");

const made: string[] = [];

/** A temporary build folder holding `files` (paths relative to it) plus a page, so it is never empty. */
function outDir(files: string[]): string {
  const dir = mkdtempSync(path.join(os.tmpdir(), "medcpt-out-"));
  made.push(dir);
  for (const f of ["index.html", "_next/static/chunks/app.js", ...files]) {
    mkdirSync(path.dirname(path.join(dir, f)), { recursive: true });
    writeFileSync(path.join(dir, f), "x");
  }
  return dir;
}

const ASYNCIFY = ["ort/ort-wasm-simd-threaded.asyncify.mjs", "ort/ort-wasm-simd-threaded.asyncify.wasm"];

afterEach(() => {
  for (const d of made.splice(0)) rmSync(d, { recursive: true, force: true });
});

describe("medcptOutputProblems: the public build (switch off)", () => {
  it("a public build with a medcpt.worker file fails", () => {
    const dir = outDir(["_next/static/media/medcpt.worker.3a52m3-kns5ue.ts"]);
    expect(medcptOutputProblems(dir, { withSwitch: false }).join("\n")).toMatch(/medcpt\.worker/);
  });

  it("a public build with ort/ fails", () => {
    const dir = outDir(["ort/readme.txt"]);
    expect(medcptOutputProblems(dir, { withSwitch: false }).join("\n")).toMatch(/ort/);
  });

  it("a public build with _next/static/media/ort-wasm-simd-threaded.asyncify.x.wasm fails", () => {
    const dir = outDir(["_next/static/media/ort-wasm-simd-threaded.asyncify.x.wasm"]);
    expect(medcptOutputProblems(dir, { withSwitch: false }).join("\n")).toMatch(/ort-wasm-simd-threaded\.asyncify\.x\.wasm/);
  });

  it("a clean public build passes", () => {
    expect(medcptOutputProblems(outDir([]), { withSwitch: false })).toEqual([]);
  });
});

describe("medcptOutputProblems: the switch build", () => {
  it("a switch build with only the asyncify files passes", () => {
    expect(medcptOutputProblems(outDir(ASYNCIFY), { withSwitch: true })).toEqual([]);
  });

  it("a switch build may also hold the asyncify wasm the bundler copies into _next/static/media", () => {
    const dir = outDir([...ASYNCIFY, "_next/static/media/ort-wasm-simd-threaded.asyncify.0phdreyubz4lg.wasm"]);
    expect(medcptOutputProblems(dir, { withSwitch: true })).toEqual([]);
  });

  it("a switch build with a jsep or plain variant anywhere fails", () => {
    for (const extra of [
      "ort/ort-wasm-simd-threaded.jsep.wasm",
      "ort/ort-wasm-simd-threaded.wasm",
      "ort/ort-wasm-simd-threaded.jspi.mjs",
      "_next/static/media/ort-wasm-simd-threaded.jsep.0phdreyubz4lg.wasm",
      "_next/static/media/ort-wasm-relaxed-simd.x.wasm",
    ]) {
      const problems = medcptOutputProblems(outDir([...ASYNCIFY, extra]), { withSwitch: true });
      expect(problems.join("\n"), extra).toContain(extra);
    }
  });

  it("a switch build missing ort/…asyncify.wasm fails", () => {
    const problems = medcptOutputProblems(outDir(["ort/ort-wasm-simd-threaded.asyncify.mjs"]), { withSwitch: true });
    expect(problems.join("\n")).toMatch(/ort\/ort-wasm-simd-threaded\.asyncify\.wasm/);
  });
});

describe("the build runs the check", () => {
  it("the build script runs the check after csp-first (then the SPEC-034 D4 test-hook check)", () => {
    const pkg = JSON.parse(read("package.json")) as { scripts: Record<string, string> };
    expect(pkg.scripts.build).toBe("next build && node scripts/csp-first.mjs && node scripts/check-medcpt-output.mjs out && node scripts/check-no-test-hooks.mjs out");
  });

  it("build-medcpt-eval copies only ort-wasm-simd-threaded.asyncify.* files", () => {
    const src = read("scripts/build-medcpt-eval.mjs");
    expect(src).toContain(String.raw`/^ort-wasm-simd-threaded\.asyncify\.(mjs|wasm)$/`);
    // The old filter copied every variant (jsep, jspi, plain); the Task 7 draft copied jsep only. Both must be gone.
    expect(src).not.toContain(String.raw`/^ort-wasm-simd-threaded.*\.(mjs|wasm)$/`);
    expect(src).not.toContain(String.raw`/^ort-wasm-simd-threaded\.jsep\.(mjs|wasm)$/`);
  });
});

// Review Important 1 (Task 7): the CLI's entry guard compared the module's real path with argv[1] as given, so run
// through a symlinked path it skipped main() and exited 0 with no output: the gate failed open.
describe("the CLI", () => {
  const SCRIPT = path.join(WEB, "scripts", "check-medcpt-output.mjs");
  const FLAG = "NEXT_PUBLIC_TEST_MEDCPT";

  /** The test process's env without the switch flag, plus `extra`. */
  function env(extra: Record<string, string> = {}): NodeJS.ProcessEnv {
    const e: NodeJS.ProcessEnv = { ...process.env, ...extra };
    if (!(FLAG in extra)) delete e[FLAG];
    return e;
  }
  const run = (script: string, dir: string, extra?: Record<string, string>) =>
    spawnSync(process.execPath, [script, dir], { env: env(extra), encoding: "utf8" });

  it("a violating public build exits 1 and prints the problem", () => {
    const r = run(SCRIPT, outDir(["_next/static/media/medcpt.worker.x.ts"]));
    expect(r.status).toBe(1);
    expect(r.stderr).toContain("_next/static/media/medcpt.worker.x.ts");
  });

  it("run through a symlink to the script, a violating public build still exits 1 (regression: failed open)", () => {
    const linkDir = mkdtempSync(path.join(os.tmpdir(), "medcpt-link-"));
    made.push(linkDir);
    const link = path.join(linkDir, "check-medcpt-output.mjs");
    symlinkSync(SCRIPT, link);
    const r = run(link, outDir(["_next/static/media/medcpt.worker.x.ts"]));
    expect(r.status).toBe(1);
    expect(r.stderr).toContain("_next/static/media/medcpt.worker.x.ts");
  });

  it("a clean public build exits 0", () => {
    const r = run(SCRIPT, outDir([]));
    expect(r.status).toBe(0);
    expect(r.stdout).toContain("OK (public build)");
  });

  it("a missing output folder exits 1", () => {
    const dir = path.join(outDir([]), "no-such-out");
    const r = run(SCRIPT, dir);
    expect(r.status).toBe(1);
    expect(r.stderr).toContain("not found");
  });

  it("the switch flag selects switch mode: asyncify-only passes with it and fails without it", () => {
    const dir = outDir(ASYNCIFY);
    const withFlag = run(SCRIPT, dir, { [FLAG]: "1" });
    expect(withFlag.status).toBe(0);
    expect(withFlag.stdout).toContain("OK (switch build)");
    const without = run(SCRIPT, dir);
    expect(without.status).toBe(1);
    expect(without.stderr).toContain("FAIL (public build)");
  });
});
