// SPEC-031 D7 (M5 Task 6): `score:metrics --found <file>` scores the values the browser model labelled, with the
// unchanged rules. Synthetic PMIDs and values only. No sentence, title or abstract may reach the result.
import { describe, expect, it } from "vitest";

import { runMetricsScoring, type FsLike, type RunDeps } from "@/lib/scoring-run";

class MemFs implements FsLike {
  files = new Map<string, string>();
  async readTextIfExists(p: string) {
    return this.files.get(p) ?? null;
  }
  async writeText(p: string, t: string) {
    this.files.set(p, t);
  }
  written(dir: string) {
    return [...this.files.keys()].filter((k) => k.startsWith(dir));
  }
}
const NOW = new Date("2026-12-14T15:30:45.123Z");
const OUT = "/out";
const pmidOf = (i: number) => String(90000000 + i);
const range = (n: number) => Array.from({ length: n }, (_, i) => i + 1);

/** A client that fails the test if the run touches PubMed. */
const throwingClient = () => ({
  search: async () => {
    throw new Error("search must not be called");
  },
  fetchRecords: async () => {
    throw new Error("fetchRecords must not be called");
  },
});
const deps = (fs: FsLike): RunDeps => ({ fs, client: throwingClient() as unknown as RunDeps["client"], now: () => NOW });

const labels = () =>
  range(30).map((i) => ({
    pmid: pmidOf(i),
    metrics: [
      { kind: "auc", value: 0.8 + (i % 10) / 100, unit: null },
      { kind: "n", value: 1000 + i, unit: null },
    ],
  }));
const foundFor = () =>
  labels().flatMap((l) => l.metrics.map((m) => ({ pmid: l.pmid, kind: m.kind, value: m.value, unit: m.unit })));
const foundFile = (over: Record<string, unknown> = {}) => ({
  set: "dev1",
  modelId: "synthetic-model-id",
  adapter: "synthetic-vendor synthetic-arch",
  promptSha256: "a".repeat(64),
  found: foundFor(),
  missingPmids: [] as string[],
  callMs: [1200, 900],
  statuses: { labelled: 30 },
  dropped: { unknown_id: 2, contradicted: 0, auc_range: 1, ratio_range: 0, n_not_whole: 0, follow_up_no_unit: 0 },
  ...over,
});
const opts = { labelsPath: "/l.json", outDir: OUT, foundPath: "/f.json" };
function setup(file: unknown = foundFile()) {
  const fs = new MemFs();
  fs.files.set("/l.json", JSON.stringify(labels()));
  fs.files.set("/f.json", typeof file === "string" ? file : JSON.stringify(file));
  return fs;
}

describe("runMetricsScoring with a found file", () => {
  it("scores a found file with the unchanged rules and fetches nothing", async () => {
    const fs = setup();
    const out = await runMetricsScoring(opts, deps(fs)); // the client throws if called
    expect(out.exitCode).toBe(0);
    const saved = JSON.parse(fs.files.get(out.outPath!)!);
    expect(saved.score).toMatchObject({ precision: 1, recall: 1, correct: 60, found: 60, labelled: 60, papers: 30, pass: true });
    expect(saved.found).toHaveLength(60);
  });

  it("scores a wrong value as the rules do (exit 1 once precision falls under the threshold)", async () => {
    const f = foundFile({ found: foundFor().map((m, i) => (i < 8 && m.kind === "n" ? m : i < 8 ? { ...m, value: 0.01 } : m)) });
    const out = await runMetricsScoring(opts, deps(setup(f)));
    expect(out.exitCode).toBe(1);
  });

  it("records source, modelId, adapter, promptSha256, callMs, drop counts and the input sha256 values", async () => {
    const fs = setup();
    const out = await runMetricsScoring({ ...opts, pmidsPath: "/p.json" }, deps((fs.files.set("/p.json", "[]"), fs)));
    const saved = JSON.parse(fs.files.get(out.outPath!)!);
    expect(saved).toMatchObject({
      source: "model",
      modelId: "synthetic-model-id",
      adapter: "synthetic-vendor synthetic-arch",
      promptSha256: "a".repeat(64),
      callMs: [1200, 900],
      statuses: { labelled: 30 },
    });
    expect(saved.labelsSha256).toMatch(/^[0-9a-f]{64}$/);
    expect(saved.pmidsSha256).toMatch(/^[0-9a-f]{64}$/);
    expect(saved.foundSha256).toMatch(/^[0-9a-f]{64}$/);
  });

  it("records the summed dropped counts by reason (T6-R3)", async () => {
    const fs = setup();
    const out = await runMetricsScoring(opts, deps(fs));
    expect(JSON.parse(fs.files.get(out.outPath!)!).dropped).toEqual({
      unknown_id: 2,
      contradicted: 0,
      auc_range: 1,
      ratio_range: 0,
      n_not_whole: 0,
      follow_up_no_unit: 0,
    });
  });

  it("a found file with a PMID outside the labels counts it as ignored, as today", async () => {
    const f = foundFile({ found: [...foundFor(), { pmid: "90009999", kind: "n", value: 5, unit: null }] });
    const fs = setup(f);
    const out = await runMetricsScoring(opts, deps(fs));
    const saved = JSON.parse(fs.files.get(out.outPath!)!);
    expect(saved.score.ignored).toBe(1);
    expect(out.exitCode).toBe(0);
  });

  it("missingPmids come from the file and make the run incomplete (exit 2)", async () => {
    const out = await runMetricsScoring(opts, deps(setup(foundFile({ missingPmids: [pmidOf(30)] }))));
    expect(out.exitCode).toBe(2);
    expect(out.lines.join("\n")).toContain(pmidOf(30));
  });

  it("an unreadable found file is exit 3 with no result written", async () => {
    for (const bad of ["{not json", JSON.stringify({ found: "no" }), JSON.stringify(foundFile({ found: [{ pmid: "1", kind: "zzz", value: 1, unit: null }] })), JSON.stringify(foundFile({ callMs: "slow" }))]) {
      const fs = setup(bad);
      const out = await runMetricsScoring(opts, deps(fs));
      expect(out.exitCode).toBe(3);
      expect(fs.written(OUT)).toEqual([]);
    }
    const fs = setup();
    fs.files.delete("/f.json");
    expect((await runMetricsScoring(opts, deps(fs))).exitCode).toBe(3);
    expect(fs.written(OUT)).toEqual([]);
  });

  it("--found with --records-xml is exit 3", async () => {
    const out = await runMetricsScoring({ ...opts, recordsXmlPath: "/r.xml" }, deps(setup()));
    expect(out.exitCode).toBe(3);
  });

  it("the rule baseline's file has no model fields, so its saved keys stay as they were", async () => {
    const fs = new MemFs();
    fs.files.set("/l.json", JSON.stringify(labels()));
    const client = { ...throwingClient(), fetchRecords: async () => [] };
    const out = await runMetricsScoring({ labelsPath: "/l.json", outDir: OUT }, { fs, client: client as unknown as RunDeps["client"], now: () => NOW });
    const saved = JSON.parse(fs.files.get(out.outPath!)!);
    for (const k of ["source", "modelId", "adapter", "promptSha256", "callMs", "statuses", "dropped", "foundSha256"]) expect(saved).not.toHaveProperty(k);
  });
});
