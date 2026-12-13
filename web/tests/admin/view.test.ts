import { describe, expect, it } from "vitest";
import type { BuildInfo } from "@/lib/admin/build-info";
import type { DeployRow } from "@/lib/admin/deploys";
import type { AdminRow, Kind, KindSection } from "@/lib/admin/types";
import { buildAdminView, DEPLOY_RULE } from "@/lib/admin/view";

function row(kind: Kind, over: Partial<AdminRow>): AdminRow {
  return { kind, date: "2030-01-05T10:00:00Z", commit: "abc1234", file: "x.json", verdict: "pass", numbers: {}, ...over };
}
function sections(over: Partial<Record<Kind, KindSection>> = {}): Record<Kind, KindSection> {
  const empty = (kind: Kind): KindSection => ({ kind, rows: [], earlier: 0 });
  return { search: empty("search"), rank: empty("rank"), metrics: empty("metrics"), answers: empty("answers"), ...over };
}
const info = (over: Partial<BuildInfo> = {}): BuildInfo => ({
  commit: "d00dfee",
  builtAt: "2030-03-04T05:06:07.000Z",
  kind: "deploy",
  runUrl: "https://example.test/o/r/actions/runs/9",
  switches: { metrics: false, answer: false, medcpt: false },
  ...over,
});
const view = (s = sections(), b = info(), d: DeployRow[] = []) => buildAdminView(s, b, d);
const sec = (v: ReturnType<typeof view>, k: Kind) => v.sections.find((x) => x.kind === k)!;

describe("admin view: header and checks", () => {
  it("states the build commit, time and the three switches", () => {
    const h = view().header;
    expect(h.title).toBe("This build: d00dfee, built 2030-03-04 05:06 UTC");
    expect(h.switches).toEqual([
      { label: "Metrics", on: false },
      { label: "Cited answer", on: false },
      { label: "MedCPT ranking", on: false },
    ]);
  });
  it("reports a switch that is on", () => {
    expect(view(sections(), info({ switches: { metrics: true, answer: false, medcpt: true } })).header.switches.map((s) => s.on)).toEqual([true, false, true]);
  });
  it("deploy build: the D14 sentence plus the run link", () => {
    expect(view().checks).toEqual({ text: DEPLOY_RULE, link: { href: "https://example.test/o/r/actions/runs/9", label: "Open the run that built this page" } });
  });
  it("CI build that is not a deploy", () => {
    expect(view(sections(), info({ kind: "ci-not-deploy" })).checks.text).toBe("Not a deploy build");
    expect(view(sections(), info({ kind: "ci-not-deploy" })).checks.link?.href).toBe("https://example.test/o/r/actions/runs/9");
  });
  it("local build: no link", () => {
    expect(view(sections(), info({ kind: "local", runUrl: null })).checks).toEqual({ text: "Local build, not deployed", link: null });
  });
});

describe("admin view: sections", () => {
  it("keeps the section order and gives each a Not run state when empty, never a 0", () => {
    const v = view();
    expect(v.sections.map((s) => s.kind)).toEqual(["search", "answers", "rank", "metrics"]);
    for (const s of v.sections) {
      expect(s.rows).toEqual([]);
      expect(s.notRun).toBe("Not run");
    }
  });
  it("tags answers, rank and metrics Off on the site when their switch is false, and not search", () => {
    const v = view();
    expect(sec(v, "search").offTag).toBeNull();
    for (const k of ["answers", "rank", "metrics"] as const) expect(sec(v, k).offTag).toMatch(/^Off on the site/);
    const on = view(sections(), info({ switches: { metrics: true, answer: true, medcpt: true } }));
    for (const k of ["answers", "rank", "metrics"] as const) expect(sec(on, k).offTag).toBeNull();
  });
  // Regression (Task 5 review minor 1): lowercasing the section title printed "medcpt ranking".
  it("keeps product names as written in the off tag", () => {
    expect(sec(view(), "rank").offTag).toBe("Off on the site: MedCPT ranking stays off until its gate passes");
  });
  it("shows the earlier-runs count only when positive", () => {
    const s = sections({ search: { kind: "search", rows: [row("search", { numbers: {} })], earlier: 3 } });
    expect(sec(view(s), "search").earlier).toBe("3 earlier runs");
    const one = sections({ search: { kind: "search", rows: [row("search", {})], earlier: 1 } });
    expect(sec(view(one), "search").earlier).toBe("1 earlier run");
    expect(sec(view(sections({ search: { kind: "search", rows: [row("search", {})], earlier: 0 } })), "search").earlier).toBeNull();
  });
  it("date is the day; a missing commit reads not committed", () => {
    const s = sections({ rank: { kind: "rank", earlier: 0, rows: [row("rank", { commit: null, numbers: { meanMedcpt: 0.9, meanPubmed: 0.8, difference: 0.1, medianMs50: 10000, ndcgMarginThreshold: 0.05, speedThresholdMs: 15000 } })] } });
    const r = sec(view(s), "rank").rows[0];
    expect(r.date).toBe("2030-01-05");
    expect(r.commit).toBe("not committed");
  });
});

describe("admin view: search rows", () => {
  const n = { hitAt5: 4, returned: 10, failed: 0, unratedCount: 33, complete: false, hitsNeeded: 8, questions: 10 };
  const get = (r: AdminRow) => sec(view(sections({ search: { kind: "search", rows: [r], earlier: 0 } })), "search").rows[0];
  it("incomplete: so far, unrated count, no Pass or Fail", () => {
    const r = get(row("search", { verdict: "incomplete", numbers: n }));
    expect(r.headline).toBe("4 of 10 so far · 33 papers unrated");
    expect(r.verdict).toEqual({ label: "Incomplete", tone: "incomplete" });
    expect(JSON.stringify(r)).not.toMatch(/Pass|Fail/);
  });
  it("incomplete with one unrated paper uses the singular", () => {
    expect(get(row("search", { verdict: "incomplete", numbers: { ...n, unratedCount: 1 } })).headline).toBe("4 of 10 so far · 1 paper unrated");
  });
  it("complete: score, needs, Pass or Fail", () => {
    const p = get(row("search", { verdict: "pass", numbers: { ...n, hitAt5: 9, unratedCount: 0, complete: true } }));
    expect(p.headline).toBe("9 of 10 · needs 8");
    expect(p.verdict).toEqual({ label: "Pass", tone: "pass" });
    const f = get(row("search", { verdict: "fail", numbers: { ...n, hitAt5: 5, unratedCount: 0, complete: true } }));
    expect(f.verdict).toEqual({ label: "Fail", tone: "fail" });
  });
  it("names failed searches, so a run with failed PubMed searches doesn't look clean (M4-F2)", () => {
    const c = get(row("search", { verdict: "fail", numbers: { ...n, hitAt5: 8, returned: 8, failed: 2, unratedCount: 0, complete: true } }));
    expect(c.headline).toBe("8 of 10 · needs 8 · 2 searches stopped or failed");
    const i = get(row("search", { verdict: "incomplete", numbers: { ...n, returned: 9, failed: 1 } }));
    expect(i.headline).toBe("4 of 10 so far · 33 papers unrated · 1 search stopped or failed");
  });

  it("names searches that returned no papers, so a Fail from them carries its reason (M4-F2, review finding 1)", () => {
    // scoring.ts: returned counts ok searches with at least one PMID; returned < questions fails the run on its own.
    const one = get(row("search", { verdict: "fail", numbers: { ...n, hitAt5: 9, returned: 9, failed: 0, unratedCount: 0, complete: true } }));
    expect(one.headline).toBe("9 of 10 · needs 8 · 1 search returned no papers");
    const both = get(row("search", { verdict: "fail", numbers: { ...n, hitAt5: 7, returned: 6, failed: 2, unratedCount: 0, complete: true } }));
    expect(both.headline).toBe("7 of 10 · needs 8 · 2 searches stopped or failed · 2 searches returned no papers");
    const clean = get(row("search", { verdict: "pass", numbers: { ...n, hitAt5: 10, returned: 10, failed: 0, unratedCount: 0, complete: true } }));
    expect(clean.headline).toBe("10 of 10 · needs 8");
  });
  it("a re-score says which run it re-scored", () => {
    const r = get(row("search", { verdict: "pass", rescoreOf: "score-search-X.json", numbers: { ...n, complete: true, unratedCount: 0 } }));
    expect(r.note).toBe("Re-score of score-search-X.json");
    expect(get(row("search", { verdict: "pass", numbers: { ...n, complete: true } })).note).toBeNull();
  });
});

describe("admin view: other kinds", () => {
  it("rank: nDCG to 3 decimals, signed difference, seconds to 1 decimal, Pass or Fail", () => {
    const r = sec(
      view(sections({ rank: { kind: "rank", earlier: 0, rows: [row("rank", { verdict: "fail", numbers: { meanMedcpt: 0.8964, meanPubmed: 0.806, difference: 0.0904, medianMs50: 119000, ndcgMarginThreshold: 0.05, speedThresholdMs: 15000 } })] } })),
      "rank",
    ).rows[0];
    expect(r.headline).toBe("nDCG@10 0.896 vs 0.806 (+0.090)");
    expect(r.detail).toBe("Needs at least +0.050 · median 119.0 s for 50 papers, limit 15.0 s");
    expect(r.verdict).toEqual({ label: "Fail", tone: "fail" });
  });
  it("rank: a negative difference keeps its minus sign", () => {
    const r = sec(view(sections({ rank: { kind: "rank", earlier: 0, rows: [row("rank", { numbers: { meanMedcpt: 0.7, meanPubmed: 0.8, difference: -0.1, medianMs50: 1000, ndcgMarginThreshold: 0.05, speedThresholdMs: 15000 } })] } })), "rank").rows[0];
    expect(r.headline).toBe("nDCG@10 0.700 vs 0.800 (-0.100)");
  });
  it("metrics: precision and recall against thresholds", () => {
    const r = sec(view(sections({ metrics: { kind: "metrics", earlier: 0, rows: [row("metrics", { verdict: "fail", numbers: { precision: 0.897, recall: 0.603, precisionThreshold: 0.95, recallThreshold: 0.7 } })] } })), "metrics").rows[0];
    expect(r.headline).toBe("Precision 0.897 · recall 0.603");
    expect(r.detail).toBe("Needs precision 0.950 and recall 0.700");
    expect(r.verdict).toEqual({ label: "Fail", tone: "fail" });
  });
  it("answers: k of N answered, no Pass or Fail, the model id", () => {
    const r = sec(view(sections({ answers: { kind: "answers", earlier: 0, rows: [row("answers", { verdict: "none", numbers: { modelId: "model-x", total: 10, answered: 9 } })] } })), "answers").rows[0];
    expect(r.headline).toBe("9 of 10 answered");
    expect(r.detail).toBe("Model: model-x");
    expect(r.verdict).toEqual({ label: "Not scored here", tone: "none" });
    expect(JSON.stringify(r)).not.toMatch(/Pass|Fail/);
  });
});

describe("admin view: deploy history", () => {
  it("passes rows through with date to the minute when a time is present", () => {
    const d: DeployRow[] = [
      { date: "2030-02-01T03:04:05Z", commit: "aaa1111", summary: "One", decision: "D-1" },
      { date: "2030-01-01", commit: "bbb2222", summary: "Two", decision: "D-2" },
    ];
    expect(view(sections(), info(), d).deploys).toEqual([
      { date: "2030-02-01 03:04 UTC", commit: "aaa1111", summary: "One", decision: "D-1" },
      { date: "2030-01-01", commit: "bbb2222", summary: "Two", decision: "D-2" },
    ]);
  });
  it("is empty when there are none", () => {
    expect(view().deploys).toEqual([]);
  });
});
