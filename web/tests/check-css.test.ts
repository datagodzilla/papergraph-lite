// Regression: `npm run check:css` passed on its own text. Tailwind v4 scans web/scripts/, so the
// literal ".h-64{" in check-css.mjs made Tailwind emit .h-64 even though no page used it
// (open item at the M0 sign-off, decisions.md GATE-M0; /fix-it-prompt 2026-12-01).
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const web = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel: string) => readFileSync(path.join(web, rel), "utf8");

function sourceFiles(dir: string): string[] {
  return readdirSync(path.join(web, dir), { recursive: true })
    .map(String)
    .filter((f) => /\.(tsx?|jsx?|mdx?)$/.test(f))
    .map((f) => path.join(dir, f));
}

function requiredUtilities(): string[] {
  const list = read("scripts/check-css.mjs").match(/const required = \[([^\]]*)\]/);
  expect(list, "check-css.mjs keeps its list in `const required = [...]`").not.toBeNull();
  return [...list![1].matchAll(/"\.([\w-]+)\{"/g)].map((m) => m[1]);
}

describe("check:css (regression: passed on its own text)", () => {
  it("requires only utilities the app itself uses in app/ or components/", () => {
    const app = [...sourceFiles("app"), ...sourceFiles("components")].map(read).join("\n");
    const required = requiredUtilities();
    expect(required.length).toBeGreaterThan(0);
    const unused = required.filter(
      (cls) => !new RegExp(`(^|[\\s"'\`:])${cls.replace(/-/g, "\\-")}($|[\\s"'\`])`, "m").test(app),
    );
    expect(unused, "utilities check:css requires but no page or component uses").toEqual([]);
  });

  it("keeps web/scripts/ out of Tailwind's source scan", () => {
    const css = read("app/globals.css");
    expect(css).toMatch(/@source\s+not\s+["']\.\.\/scripts\/?["']/);
  });
});
