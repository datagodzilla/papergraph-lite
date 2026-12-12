// Every test build that a script moves out of out/ (out-fake-model, out-answers-eval, out-medcpt-eval, ...) holds
// minified bundles. ESLint must skip them, or `npm run lint` and `make check-committed` fail locally whenever one
// exists; CI never has them, so it can't catch this. Git must skip them too: they are never committed.
// Regression (2026-12-12): out-medcpt-eval/ was gitignored but not in eslint.config.mjs (60 errors after a live run).
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const WEB = path.resolve(__dirname, "..");
const read = (p: string) => readFileSync(path.resolve(WEB, p), "utf8");

function buildFolders(): string[] {
  const found = new Set<string>();
  for (const f of readdirSync(path.join(WEB, "scripts")).filter((n) => n.endsWith(".mjs"))) {
    for (const m of read(`scripts/${f}`).matchAll(/renameSync\("out",\s*"([^"]+)"\)/g)) found.add(m[1]);
  }
  return [...found].sort();
}

describe("test build folders are ignored by ESLint and git", () => {
  it("finds the build scripts' folders (the check can't pass on an empty list)", () => {
    expect(buildFolders()).toEqual(expect.arrayContaining(["out-answers-eval", "out-fake-model", "out-medcpt-eval"]));
  });

  it.each(buildFolders())("%s is in eslint.config.mjs globalIgnores (regression)", (dir) => {
    expect(read("eslint.config.mjs")).toContain(`"${dir}/**"`);
  });

  it.each(buildFolders())("%s is in the repository .gitignore", (dir) => {
    expect(read("../.gitignore").split("\n")).toContain(`/web/${dir}/`);
  });
});
