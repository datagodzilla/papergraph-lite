// SPEC-025: fail when the production build's CSS has no compiled Tailwind utilities.
// Run after `next build` (either bundler): `npm run check:css`.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

// webpack writes .next/static/css/*.css, Turbopack .next/static/chunks/*.css: search all of static/.
const dir = join(process.cwd(), ".next", "static");
let files = [];
try {
  files = readdirSync(dir, { recursive: true }).filter((f) => String(f).endsWith(".css"));
} catch {
  console.error(`check:css: no ${dir}; run a build first`);
  process.exit(1);
}
if (files.length === 0) {
  console.error(`check:css: no .css files under ${dir}; run a build first`);
  process.exit(1);
}
const css = files.map((f) => readFileSync(join(dir, String(f)), "utf8")).join("\n");
// Utilities the graph containers need to have height (Ask evidence graph, trace explorer).
const required = [".h-64{", ".flex{", ".w-full{"];
const missing = required.filter((rule) => !css.includes(rule));
const raw = /@theme\s+default\s*\{/.test(css);
if (missing.length || raw) {
  console.error(`check:css: FAIL; missing ${missing.join(", ") || "none"}${raw ? "; raw @theme found (Tailwind not compiled)" : ""}`);
  process.exit(1);
}
console.log(`check:css: OK (${files.length} files, compiled utilities present)`);
