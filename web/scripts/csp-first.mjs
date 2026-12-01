// Post-build step: moves the CSP meta tag to the start of <head> in every HTML file under out/.
// A meta CSP only covers what comes after it, so nothing that loads may come before it.
// The tag is moved exactly as React rendered it; this file never builds or repeats the policy.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const RAW_TEXT = new Set(["script", "style", "title", "textarea"]);

/** Returns the end of the tag that starts at `from` (index after its `>`), honouring quoted values. */
function tagEnd(html, from) {
  let quote = null;
  for (let i = from; i < html.length; i++) {
    const c = html[i];
    if (quote) {
      if (c === quote) quote = null;
    } else if (c === '"' || c === "'") quote = c;
    else if (c === ">") return i + 1;
  }
  return -1;
}

/** Lists the elements directly in <head>, skipping script, style and comment contents. */
function parseHead(html) {
  const open = /<head(\s[^>]*)?>/i.exec(html);
  if (!open) throw new Error("no <head> found");
  const elements = [];
  let i = open.index + open[0].length;
  while (i < html.length) {
    const lt = html.indexOf("<", i);
    if (lt === -1) throw new Error("no </head> found");
    if (html.startsWith("<!--", lt)) {
      const end = html.indexOf("-->", lt + 4);
      if (end === -1) throw new Error("unterminated comment in <head>");
      i = end + 3;
      continue;
    }
    const close = /^<\/([a-zA-Z][^\s>]*)/.exec(html.slice(lt, lt + 40));
    if (close) {
      const end = tagEnd(html, lt);
      if (close[1].toLowerCase() === "head") return { elements, headStart: open.index + open[0].length, headEnd: lt };
      i = end === -1 ? html.length : end;
      continue;
    }
    const m = /^<([a-zA-Z][^\s/>]*)/.exec(html.slice(lt, lt + 40));
    if (!m) {
      i = lt + 1;
      continue;
    }
    const name = m[1].toLowerCase();
    let end = tagEnd(html, lt);
    if (end === -1) throw new Error("unterminated tag in <head>");
    const tag = html.slice(lt, end);
    if (RAW_TEXT.has(name) && !tag.endsWith("/>")) {
      const closer = new RegExp(`</${name}\\s*>`, "i").exec(html.slice(end));
      if (!closer) throw new Error(`unterminated <${name}> in <head>`);
      end += closer.index + closer[0].length;
    }
    elements.push({ name, start: lt, end, tag });
    i = end;
  }
  throw new Error("no </head> found");
}

const isCsp = (el) =>
  el.name === "meta" && /\shttp-equiv\s*=\s*["']?content-security-policy["'\s/>]/i.test(el.tag);
const isCharset = (el) => el.name === "meta" && /\scharset\s*=/i.test(el.tag);

/** Moves the one CSP meta tag to the start of <head> (after a leading charset meta). Throws if the page is not fit. */
export function moveCspFirst(html) {
  const { elements } = parseHead(html);
  const csp = elements.filter(isCsp);
  if (csp.length !== 1) throw new Error(`expected exactly one CSP meta tag, found ${csp.length}`);
  const [tag] = csp;
  const without = html.slice(0, tag.start) + html.slice(tag.end);
  const rest = parseHead(without);
  const first = rest.elements[0];
  const at = first && isCharset(first) ? first.end : rest.headStart;
  return without.slice(0, at) + tag.tag + without.slice(at);
}

/** Returns a list of problems; empty means exactly one CSP tag with nothing that loads before it. */
export function checkCspFirst(html) {
  let parsed;
  try {
    parsed = parseHead(html);
  } catch (e) {
    return [e.message];
  }
  const csp = parsed.elements.filter(isCsp);
  if (csp.length !== 1) return [`expected exactly one CSP meta tag, found ${csp.length}`];
  const before = parsed.elements.slice(0, parsed.elements.indexOf(csp[0]));
  return before.filter((el) => el.name !== "meta").map((el) => `<${el.name}> comes before the CSP tag`);
}

function htmlFiles(dir) {
  return readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((e) => e.isFile() && e.name.endsWith(".html"))
    .map((e) => join(e.parentPath, e.name));
}

function main() {
  const out = resolve(process.cwd(), "out");
  let files;
  try {
    files = htmlFiles(out);
  } catch {
    files = [];
  }
  if (files.length === 0) {
    console.error(`csp-first: no .html files under ${out}; run next build first`);
    process.exit(1);
  }
  const failures = [];
  for (const f of files) {
    try {
      const before = readFileSync(f, "utf8");
      const after = moveCspFirst(before);
      const problems = checkCspFirst(after);
      if (problems.length) throw new Error(problems.join("; "));
      if (after !== before) writeFileSync(f, after);
    } catch (e) {
      failures.push(`${f}: ${e.message}`);
    }
  }
  if (failures.length) {
    console.error(`csp-first: FAIL\n${failures.join("\n")}`);
    process.exit(1);
  }
  console.log(`csp-first: OK (${files.length} html files)`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
