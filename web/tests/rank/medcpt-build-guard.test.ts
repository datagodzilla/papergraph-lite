// SPEC-027 D4 (M8): the public build must not carry the MedCPT worker or the ONNX runtime. A dynamic import() keeps
// them out of the page's first load but not out of out/ (Max's public build, 2026-12-12 18:37, failed
// scripts/check-medcpt-output.mjs). So every way from the page into the worker graph sits behind the literal
// `process.env.NEXT_PUBLIC_TEST_MEDCPT === "1"`, which next.config.ts always defines ("" unless the eval build sets
// "1"), so the bundler folds it to a constant and drops the import in a public build.
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";

import { SHOW_MEDCPT } from "@/lib/config";

const loadMedcptScorer = vi.fn(async () => async () => [1]);
vi.mock("@/lib/rank/medcpt-model", () => ({ loadMedcptScorer }));

const WEB = process.cwd();
const read = (rel: string) => readFileSync(join(WEB, rel), "utf8");
/** The worker graph: these files, and anything only they import, must never be reached from a public page. */
const GRAPH = [join("lib", "rank", "medcpt-model.ts"), join("lib", "rank", "medcpt.worker.ts"), join("lib", "rank", "medcpt-scorer.ts")];
const GRAPH_REF = /medcpt-model|medcpt\.worker|medcpt-scorer|@huggingface\/transformers/;
/** Each import site, written so the import sits directly inside the guard's if-block. */
const GUARDED_IMPORT =
  /if \(process\.env\.NEXT_PUBLIC_TEST_MEDCPT === "1"\) \{\s*return import\("@\/lib\/rank\/medcpt-model"\)/g;

function sources(): string[] {
  const out: string[] = [];
  const walk = (dir: string) => {
    for (const name of readdirSync(join(WEB, dir))) {
      const rel = join(dir, name);
      if (statSync(join(WEB, rel)).isDirectory()) walk(rel);
      else if (/\.(ts|tsx|mjs|js)$/.test(name)) out.push(rel);
    }
  };
  for (const d of ["app", "components", "hooks", "lib"]) walk(d);
  return out;
}

/** Source without comments, so a file that only names the graph in a comment isn't counted. */
const code = (rel: string) => read(rel).replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:])\/\/.*$/gm, "$1");

afterEach(() => {
  vi.unstubAllEnvs();
  loadMedcptScorer.mockClear();
});

describe("the MedCPT worker graph stays out of the public build (SPEC-027 D4 M8)", () => {
  it("only components/results/rank-switch.tsx reaches into the worker graph from outside it", () => {
    const entries = sources().filter((f) => !GRAPH.includes(f) && GRAPH_REF.test(code(f)));
    expect(entries).toEqual([join("components", "results", "rank-switch.tsx")]);
  });

  it("every import of the worker graph in rank-switch.tsx sits directly behind the build-time literal", () => {
    const src = code(join("components", "results", "rank-switch.tsx"));
    const imports = src.match(/import\(\s*"@\/lib\/rank\/medcpt-model"\s*\)/g) ?? [];
    expect(imports.length).toBeGreaterThan(0);
    expect(src.match(GUARDED_IMPORT)?.length ?? 0).toBe(imports.length);
    expect(src).not.toMatch(/^\s*import\s[^(]*from\s+"@\/lib\/rank\/medcpt-model"/m);
  });

  it("next.config.ts always defines the flag, passing the eval build's value through and never setting 1 itself", () => {
    const src = read("next.config.ts");
    expect(src).toContain('env: { NEXT_PUBLIC_TEST_MEDCPT: process.env.NEXT_PUBLIC_TEST_MEDCPT ?? "" }');
    expect(src.split("NEXT_PUBLIC_TEST_MEDCPT").length - 1).toBe(2);
  });

  it("with the flag unset, the model loader rejects at once and never imports the model code (fail closed)", async () => {
    vi.stubEnv("NEXT_PUBLIC_TEST_MEDCPT", "");
    const { loadMedcptForBuild } = await import("@/components/results/rank-switch");
    const control = { signal: new AbortController().signal, onCrash: () => {} };
    await expect(loadMedcptForBuild(control)).rejects.toThrow(/not part of this build/);
    expect(loadMedcptScorer).not.toHaveBeenCalled();
  });

  it("with the flag set to 1, the model loader loads the model code", async () => {
    vi.stubEnv("NEXT_PUBLIC_TEST_MEDCPT", "1");
    const { loadMedcptForBuild } = await import("@/components/results/rank-switch");
    const control = { signal: new AbortController().signal, onCrash: () => {} };
    await expect(loadMedcptForBuild(control)).resolves.toBeTypeOf("function");
    expect(loadMedcptScorer).toHaveBeenCalledWith(undefined, undefined, control);
  });

  it("SHOW_MEDCPT is false: the decision that turns it on must also update the build guard", () => {
    expect(
      SHOW_MEDCPT,
      "SHOW_MEDCPT is on, but the MedCPT worker loads only behind `process.env.NEXT_PUBLIC_TEST_MEDCPT === \"1\"` in " +
        "components/results/rank-switch.tsx (loadMedcptForBuild), so the public build would fall back to PubMed's order. " +
        "The D9 decision that turns the switch on must update that guard (and next.config.ts) and add the ONNX runtime " +
        "copy step to the public build (SPEC-027 D4 M8).",
    ).toBe(false);
  });
});
