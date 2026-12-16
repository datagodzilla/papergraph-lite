// SPEC-034 D4 (T-068, was M5 plan Task 8 Step 6): the scripted test model and the `__loadSharedModel` hook must not
// ship in the public build. Next inlines a NEXT_PUBLIC_ variable only when it is set, so an unset test flag stays a
// runtime lookup and its branch, test model included, ships (seen in the built chunks on 2026-12-16). The fix is the
// rule tests/evals/metrics-eval-build-guard.test.ts already pins: next.config.ts always defines the flag ("" unless a
// test build sets it), and the test code is reached only inside the literal `process.env.<flag> === "1"`, so the
// branch folds away. check-no-test-hooks.mjs then proves it on the real `out/` after every `npm run build`.
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";

const WEB = process.cwd();
const read = (rel: string) => readFileSync(join(WEB, rel), "utf8");
/** Source without comments, so a file that only names the module in a comment isn't counted. */
const code = (rel: string) => read(rel).replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:])\/\/.*$/gm, "$1");
const SHARED = join("lib", "answer", "shared-model.ts");
const TEST_MODEL = join("components", "answer", "test-model.ts");
const CHECK = join("scripts", "check-no-test-hooks.mjs");

/** Test-only build flags that must fold to a constant in a public build. */
const FLAGS = [
  "NEXT_PUBLIC_TEST_FAKE_MODEL",
  "NEXT_PUBLIC_TEST_SHOW_ANSWER",
  "NEXT_PUBLIC_TEST_SHOW_METRICS",
  "NEXT_PUBLIC_TEST_METRIC_LABEL_TIMEOUT_S",
  "NEXT_PUBLIC_ANSWER_EVAL_HOOK",
];

function sources(): string[] {
  const out: string[] = [];
  const walk = (dir: string) => {
    for (const name of readdirSync(join(WEB, dir))) {
      const rel = join(dir, name);
      if (statSync(join(WEB, rel)).isDirectory()) walk(rel);
      else if (/\.(ts|tsx|mjs|js)$/.test(name)) out.push(rel);
    }
  };
  for (const d of ["app", "components", "lib"]) walk(d);
  return out;
}

describe("the scripted test model stays out of the public build (SPEC-034 D4)", () => {
  it("shared-model.ts has no static import of the test model", () => {
    const src = code(SHARED);
    expect(src).not.toMatch(/^\s*import\b[^(]*?from\s+"@\/components\/answer\/test-model"/m);
    expect(src).not.toMatch(/^\s*import\s+"@\/components\/answer\/test-model"/m);
  });

  it("only shared-model.ts refers to the test model module", () => {
    const users = sources().filter((f) => f !== TEST_MODEL && /components\/answer\/test-model/.test(code(f)));
    expect(users).toEqual([SHARED]);
  });

  it("the test model loads only by a dynamic import directly inside the literal flag check", () => {
    const src = code(SHARED);
    const imports = src.match(/import\(\s*"@\/components\/answer\/test-model"\s*\)/g) ?? [];
    expect(imports).toHaveLength(1);
    expect(src).toMatch(/if \(process\.env\.NEXT_PUBLIC_TEST_FAKE_MODEL === "1"\) \{[^}]*?import\("@\/components\/answer\/test-model"\)/);
    expect(src).not.toMatch(/fakeModelEnabled/);
  });

  it("the __loadSharedModel hook sits behind the same literal flag check", () => {
    const src = code(SHARED);
    expect(src).toMatch(/if \(typeof window !== "undefined" && process\.env\.NEXT_PUBLIC_TEST_FAKE_MODEL === "1"\) \{[^}]*__loadSharedModel/);
  });

  it("next.config.ts always defines every test flag, passing a test build's value through and never setting 1", () => {
    const src = read("next.config.ts");
    for (const flag of FLAGS) {
      expect(src).toContain(`${flag}: process.env.${flag} ?? ""`);
      expect(src.split(flag).length - 1).toBe(2);
    }
  });
});

describe("check-no-test-hooks.mjs (SPEC-034 D4)", () => {
  const dirs: string[] = [];
  afterEach(() => {
    for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true });
  });
  const folder = (files: Record<string, string>) => {
    const d = mkdtempSync(join(tmpdir(), "hooks-"));
    dirs.push(d);
    for (const [rel, text] of Object.entries(files)) {
      mkdirSync(join(d, rel, ".."), { recursive: true });
      writeFileSync(join(d, rel), text);
    }
    return d;
  };
  // The public build's environment: the scripted-model flag empty, as next.config.ts defines it when no test build sets it.
  const run = (dir: string, fakeModel = "") =>
    spawnSync(process.execPath, [join(WEB, CHECK), dir], {
      encoding: "utf8",
      env: { ...process.env, NEXT_PUBLIC_TEST_FAKE_MODEL: fakeModel },
    });

  it("fails on a build folder holding the window hook, and names the file", () => {
    const r = run(folder({ "_next/static/chunks/a.js": 'window.__loadSharedModel=()=>1;', "index.html": "<html></html>" }));
    expect(r.status).not.toBe(0);
    expect(r.stderr + r.stdout).toMatch(/_next\/static\/chunks\/a\.js/);
  });

  it("fails on a build folder holding the scripted model's labels", () => {
    const r = run(folder({ "_next/static/chunks/b.js": 'const L={"0.71 (95% CI 0.69-0.73)":"auc"};' }));
    expect(r.status).not.toBe(0);
  });

  it.each(FLAGS)("fails on a build folder that still reads %s at runtime", (flag) => {
    const r = run(folder({ "_next/static/chunks/c.js": `"1"===e.default.env.${flag}` }));
    expect(r.status).not.toBe(0);
    expect(r.stderr + r.stdout).toContain(flag);
  });

  it("lets the scripted-model test builds (flag 1) keep the hook and the labels, which they need", () => {
    const d = folder({ "_next/static/chunks/e.js": 'window.__loadSharedModel=()=>1;const L={"0.71 (95% CI 0.69-0.73)":"auc"};' });
    expect(run(d, "1").status).toBe(0);
  });

  it("still fails a scripted-model test build that reads a flag at runtime, since the flags always fold", () => {
    const d = folder({ "_next/static/chunks/f.js": '"1"===e.default.env.NEXT_PUBLIC_TEST_SHOW_ANSWER' });
    expect(run(d, "1").status).not.toBe(0);
  });

  it("passes a clean build folder", () => {
    const r = run(folder({ "_next/static/chunks/d.js": "console.log(1)", "index.html": "<html></html>" }));
    expect(r.status).toBe(0);
  });

  it("fails on an empty or missing folder, so it can't pass on nothing", () => {
    expect(run(folder({})).status).not.toBe(0);
    expect(run(join(tmpdir(), "no-such-build-folder-spec034")).status).not.toBe(0);
  });

  it("the public build runs the check on out/ after the MedCPT check", () => {
    const pkg = JSON.parse(read("package.json")) as { scripts: Record<string, string> };
    expect(pkg.scripts.build).toBe(
      "next build && node scripts/csp-first.mjs && node scripts/check-medcpt-output.mjs out && node scripts/check-no-test-hooks.mjs out",
    );
  });
});
