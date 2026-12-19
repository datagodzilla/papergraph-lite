// @vitest-environment jsdom
// SPEC-036 AC1, AC2, AC3, AC8: the palette in globals.css, the study-type tints, the Light/Dark switch, the bundled
// Geist font, and text contrast in both themes. The expected values are copied from the spec, not from the code.
import { createElement, act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { ThemeProvider } from "@/components/theme-provider";
import { ThemeSwitch } from "@/components/theme-switch";
import { STUDY_TINTS, studyTint } from "@/lib/theme";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const web = process.cwd();
const css = readFileSync(join(web, "app", "globals.css"), "utf8");

/** The custom properties of the first rule whose selector is exactly `selector`. */
function block(selector: string): Map<string, string> {
  const esc = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const m = new RegExp(`(?:^|\\n)${esc}\\s*\\{([^}]*)\\}`).exec(css);
  if (!m) throw new Error(`no ${selector} rule in globals.css`);
  return new Map([...m[1].matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)].map((d) => [d[1], d[2].trim().toLowerCase()]));
}

// [custom property, light, dark] (SPEC-036 D1).
const TOKENS: [string, string, string][] = [
  ["--background", "#f5f4f1", "#0a0a09"],
  ["--foreground", "#0c0c0d", "#f6f5f2"],
  ["--card", "#ffffff", "#151514"],
  ["--card-foreground", "#0c0c0d", "#f6f5f2"],
  ["--muted", "#efede8", "#232321"],
  ["--muted-foreground", "#65645f", "#a4a29c"],
  ["--border", "#e9e7e2", "#272725"],
  ["--input", "#cfcbc3", "#3a3936"],
  ["--primary", "#1f6fea", "#5c9dff"],
  ["--primary-foreground", "#ffffff", "#0a0a09"],
  ["--ring", "#1f6fea", "#5c9dff"],
  ["--subtle", "#faf9f7", "#1a1a19"],
  ["--foreground-2", "#3d3c39", "#dddbd5"],
  ["--accent-ink", "#1657c4", "#8ab8ff"],
  ["--accent-soft", "#e6f0ff", "#101c30"],
  ["--highlight", "#ffe2c0", "#45301a"],
  ["--ok-fg", "#0b7355", "#6fe0b6"],
  ["--ok-bg", "#e2f6ee", "#0e2a20"],
  ["--warn-ink", "#b23f0a", "#ffa273"],
  ["--warn-soft", "#fdeee3", "#2a1a10"],
  ["--destructive", "#b3204f", "#ff6f9c"],
  ["--tint-rose-fg", "#b3204f", "#ff9ab8"],
  ["--tint-rose-bg", "#fde8ee", "#2c1219"],
  ["--tint-jade-fg", "#0b7355", "#6fe0b6"],
  ["--tint-jade-bg", "#e2f6ee", "#0e2a20"],
  ["--tint-ember-fg", "#b23f0a", "#ffa273"],
  ["--tint-ember-bg", "#fdeee3", "#2a1a10"],
  ["--tint-graphite-fg", "#3d3c39", "#dddbd5"],
  ["--tint-graphite-bg", "#ecebe8", "#232321"],
];
// The answer panel is dark in both themes, so its own colours key on the page theme (`:root` and `:root.dark`).
const PANEL: [string, string, string][] = [
  ["--answer-bg", "#131312", "#1d1d1b"],
  ["--answer-border", "#2a2a27", "#33322f"],
];

describe("SPEC-036 AC1: the palette", () => {
  const light = block(":root");
  const dark = block(".dark");
  it.each(TOKENS)("%s is %s in light and %s in dark", (name, l, d) => {
    expect(light.get(name)).toBe(l);
    expect(dark.get(name)).toBe(d);
  });
  it.each(PANEL)("the answer panel's %s is %s on a light page and %s on a dark one", (name, l, d) => {
    expect(light.get(name)).toBe(l);
    expect(block(":root.dark").get(name)).toBe(d);
    expect(dark.has(name)).toBe(false); // the panel's own .dark scope must not reset it
  });
  it("each tint and token is a Tailwind colour, so components can use it", () => {
    for (const t of ["subtle", "foreground-2", "accent-ink", "accent-soft", "highlight", "ok-fg", "ok-bg", "warn-ink", "warn-soft", "answer", "answer-border"])
      expect(css).toMatch(new RegExp(`--color-${t}:\\s*var\\(--`));
    for (const t of STUDY_TINTS) {
      expect(css).toMatch(new RegExp(`--color-tint-${t}-fg:\\s*var\\(--tint-${t}-fg\\)`));
      expect(css).toMatch(new RegExp(`--color-tint-${t}-bg:\\s*var\\(--tint-${t}-bg\\)`));
    }
  });
});

describe("SPEC-036 D1: study-type tints", () => {
  it.each([
    ["Systematic review", "rose"],
    ["Meta-analysis", "rose"],
    ["Cohort study", "jade"],
    ["Case-control study", "jade"],
    ["Randomized controlled trial", "ember"],
    ["Clinical trial", "graphite"],
    ["Review", "graphite"],
    ["Unclassified", "graphite"],
  ])("%s is %s", (label, tint) => {
    expect(studyTint(label)).toBe(tint);
  });
});

// WCAG relative luminance and contrast ratio.
function lum(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const f = (c: number) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}
const ratio = (a: string, b: string) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};

describe("SPEC-036 AC8: text contrast is at least 4.5:1 in both themes", () => {
  const PAIRS: [string, string][] = [
    ["--foreground", "--background"],
    ["--foreground", "--card"],
    ["--foreground", "--highlight"],
    ["--foreground-2", "--card"],
    ["--muted-foreground", "--card"],
    ["--muted-foreground", "--background"],
    ["--muted-foreground", "--muted"],
    ["--primary-foreground", "--primary"],
    ["--accent-ink", "--card"],
    ["--accent-ink", "--accent-soft"],
    ["--ok-fg", "--ok-bg"],
    ["--warn-ink", "--warn-soft"],
    ["--warn-ink", "--card"],
    ["--destructive", "--card"],
    ...STUDY_TINTS.map((t): [string, string] => [`--tint-${t}-fg`, `--tint-${t}-bg`]),
  ];
  for (const [theme, sel] of [["light", ":root"], ["dark", ".dark"]] as const) {
    it.each(PAIRS)(`${theme}: %s on %s`, (fg, bg) => {
      const b = block(sel);
      expect(ratio(b.get(fg)!, b.get(bg)!)).toBeGreaterThanOrEqual(4.5);
    });
  }
  it.each([":root", ":root.dark"])("the answer panel's dark text reads on its background (%s)", (sel) => {
    const dark = block(".dark");
    const bg = block(sel).get("--answer-bg")!;
    for (const fg of ["--foreground", "--muted-foreground", "--accent-ink"]) expect(ratio(dark.get(fg)!, bg)).toBeGreaterThanOrEqual(4.5);
  });
});

describe("SPEC-036 AC3: Geist ships with the site", () => {
  const layout = readFileSync(join(web, "app", "layout.tsx"), "utf8");
  it("the layout loads Geist Sans and Geist Mono from the geist package and sets their variables", () => {
    expect(layout).toMatch(/from "geist\/font\/sans"/);
    expect(layout).toMatch(/from "geist\/font\/mono"/);
    expect(layout).toMatch(/GeistSans\.variable/);
    expect(layout).toMatch(/GeistMono\.variable/);
  });
  it("the font utilities use the Geist variables first, with system fonts as fallback", () => {
    expect(css).toMatch(/--font-sans:\s*var\(--font-geist-sans\),/);
    expect(css).toMatch(/--font-mono:\s*var\(--font-geist-mono\),/);
  });
  it("no app file loads a font from another site", () => {
    const files = ["app", "components", "lib"].flatMap((d) =>
      readdirSync(join(web, d), { recursive: true, withFileTypes: true })
        .filter((e) => e.isFile() && /\.(tsx?|css)$/.test(e.name))
        .map((e) => join(e.parentPath, e.name)),
    );
    for (const f of files) expect(readFileSync(f, "utf8"), f).not.toMatch(/fonts\.(googleapis|gstatic)\.com/);
  });
});

describe("SPEC-036 AC2: the Light/Dark switch", () => {
  let host: HTMLDivElement;
  let root: Root;
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.className = "";
    window.matchMedia = ((q: string) => ({
      matches: false,
      media: q,
      onchange: null,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => false,
    })) as unknown as typeof window.matchMedia;
    host = document.createElement("div");
    document.body.appendChild(host);
    root = createRoot(host);
  });
  afterEach(() => {
    act(() => root.unmount());
    host.remove();
  });

  const render = () =>
    act(async () =>
      root.render(createElement(ThemeProvider, { attribute: "class", defaultTheme: "light", enableSystem: false }, createElement(ThemeSwitch))),
    );
  const btn = (name: string) => [...host.querySelectorAll("button")].find((b) => b.textContent?.trim() === name)!;

  it("is a labelled group of two buttons, Light and Dark", async () => {
    await render();
    const group = host.querySelector('[role="group"]')!;
    expect(group.getAttribute("aria-label")).toBe("Colour theme");
    expect([...group.querySelectorAll("button")].map((b) => b.textContent?.trim())).toEqual(["Light", "Dark"]);
  });

  it("marks the current theme and switches when the other is chosen", async () => {
    await render();
    expect(btn("Light").getAttribute("aria-pressed")).toBe("true");
    expect(btn("Dark").getAttribute("aria-pressed")).toBe("false");
    await act(async () => btn("Dark").click());
    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(btn("Dark").getAttribute("aria-pressed")).toBe("true");
    expect(btn("Light").getAttribute("aria-pressed")).toBe("false");
    await act(async () => btn("Light").click());
    expect(document.documentElement.classList.contains("dark")).toBe(false);
  });
});
