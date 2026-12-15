// SPEC-031 D7 (M5 Task 6, fix round 1, T6-R8): the public build must not carry the metrics eval hook. A client module
// imported from a server component (or statically from anywhere) still emits a chunk, so the only way to the hook is a
// dynamic import() directly inside the literal `process.env.NEXT_PUBLIC_TEST_METRICS_EVAL === "1"`, which
// next.config.ts always defines ("" unless the eval build sets "1"). Same pattern as tests/rank/medcpt-build-guard.test.ts.
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const WEB = process.cwd();
const read = (rel: string) => readFileSync(join(WEB, rel), "utf8");
const LOADER = join("components", "results", "metrics-eval-loader.tsx");
const HOOK = join("components", "results", "metrics-eval-hook.tsx");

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
/** Source without comments, so a file that only names the hook in a comment isn't counted. */
const code = (rel: string) => read(rel).replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:])\/\/.*$/gm, "$1");

describe("the metrics eval hook stays out of the public build (SPEC-031 D7, T6-R8)", () => {
  it("only the loader refers to the hook module", () => {
    const users = sources().filter((f) => f !== HOOK && /metrics-eval-hook/.test(code(f)));
    expect(users).toEqual([LOADER]);
  });

  it("the loader reaches the hook only by a dynamic import directly inside the build-time literal", () => {
    const src = code(LOADER);
    const imports = src.match(/import\(\s*"@\/components\/results\/metrics-eval-hook"\s*\)/g) ?? [];
    expect(imports).toHaveLength(1);
    expect(src).toMatch(/if \(process\.env\.NEXT_PUBLIC_TEST_METRICS_EVAL === "1"\) \{[^]*?import\("@\/components\/results\/metrics-eval-hook"\)/);
    // No static import of the hook module, in any form.
    expect(src).not.toMatch(/^\s*import\b[^(]*?from\s+"@\/components\/results\/metrics-eval-hook"/m);
    expect(src).not.toMatch(/^\s*import\s+"@\/components\/results\/metrics-eval-hook"/m);
  });

  it("the page mounts the loader always and imports nothing from the hook module", () => {
    const page = code(join("app", "page.tsx"));
    expect(page).toContain("<MetricsEvalLoader />");
    expect(page).not.toMatch(/metrics-eval-hook/);
    expect(page).not.toMatch(/MetricsEvalHookMount/);
  });

  it("next.config.ts always defines the flag, passing the eval build's value through and never setting 1 itself", () => {
    const src = read("next.config.ts");
    expect(src).toContain('NEXT_PUBLIC_TEST_METRICS_EVAL: process.env.NEXT_PUBLIC_TEST_METRICS_EVAL ?? ""');
    expect(src.split("NEXT_PUBLIC_TEST_METRICS_EVAL").length - 1).toBe(2);
  });
});
