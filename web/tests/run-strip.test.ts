// SPEC-036 AC5: the "How it works" strip follows the page's own search state and reads nothing else.
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { RunStrip, stripSteps, type StripPhase } from "@/components/run-strip";

const LABELS = ["Your question", "PubMed search", "Abstracts read", "Sentences matched", "Citation counts"];
const states = (phase: StripPhase) => stripSteps(phase).map((s) => s.state);

describe("stripSteps", () => {
  it("names the five steps in order", () => {
    expect(stripSteps("idle").map((s) => s.label)).toEqual(LABELS);
  });
  it.each<[StripPhase, string[]]>([
    ["idle", ["waiting", "waiting", "waiting", "waiting", "waiting"]],
    ["loading", ["done", "running", "running", "running", "waiting"]],
    ["citations", ["done", "done", "done", "done", "running"]],
    ["done", ["done", "done", "done", "done", "done"]],
    ["failed", ["done", "failed", "waiting", "waiting", "waiting"]],
  ])("%s → %j", (phase, want) => {
    expect(states(phase)).toEqual(want);
  });
});

describe("RunStrip", () => {
  const html = (phase: StripPhase) => renderToStaticMarkup(createElement(RunStrip, { phase }));
  it("is a list the header's How it works link points to", () => {
    expect(html("idle")).toMatch(/<ol[^>]*id="how"[^>]*aria-label="How it works"/);
  });
  it("gives each step its state as data and as text for screen readers", () => {
    const out = html("citations");
    expect([...out.matchAll(/data-state="(\w+)"/g)].map((m) => m[1])).toEqual(["done", "done", "done", "done", "running"]);
    expect(out).toContain('<span class="sr-only">: running</span>');
    for (const l of LABELS) expect(out).toContain(l);
  });
});
