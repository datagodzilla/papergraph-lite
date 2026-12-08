// @vitest-environment jsdom
// SPEC-011 AC5 and AC7: score:metrics ignores the display switch, and a run reports the sha256 of its inputs.
// Synthetic records, a fake PubMed client and an in-memory file system, as in scoring.test.ts.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";

import { runMetricsScoring, type FsLike, type RunDeps } from "@/lib/scoring-run";
import type { PubmedRecord } from "@/lib/types";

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
const NOW = new Date("2026-12-02T15:30:45.123Z");
const OUT = "/out";
const pmidOf = (i: number) => String(7000 + i);
const abstractOf = (i: number) => `The AUC was 0.8${i % 10}. A total of ${1000 + i} patients were included.`;
const records = new Map(
  Array.from({ length: 30 }, (_, k) => k + 1).map((i): [string, PubmedRecord] => [
    pmidOf(i),
    {
      pmid: pmidOf(i),
      title: `Title of invented paper ${i}`,
      abstract: [{ label: null, text: abstractOf(i) }],
      mesh: [],
      keywords: [],
      articleTypes: [],
      journal: "Journal of Invented Things",
      year: 2020,
      retracted: false,
      titleSource: "article",
    },
  ]),
);
const labels = Array.from({ length: 30 }, (_, k) => k + 1).map((i) => ({
  pmid: pmidOf(i),
  metrics: [
    { kind: "auc", value: Number(`0.8${i % 10}`), unit: null },
    { kind: "n", value: 1000 + i, unit: null },
  ],
}));
function deps(fs: FsLike): RunDeps {
  return {
    fs,
    now: () => NOW,
    client: {
      search: async () => {
        throw new Error("no search in score:metrics");
      },
      fetchRecords: async (ids: string[]) => ids.flatMap((p) => (records.has(p) ? [records.get(p)!] : [])),
    },
  };
}

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("AC5: score:metrics gives the same results whatever the switch says", () => {
  it("saves identical JSON and prints identical lines with the test flag unset and set", async () => {
    const results: { text: string; lines: string[] }[] = [];
    for (const flag of ["", "1"]) {
      vi.stubEnv("NEXT_PUBLIC_TEST_SHOW_METRICS", flag);
      const fs = new MemFs();
      fs.files.set("/l.json", JSON.stringify(labels));
      const out = await runMetricsScoring({ labelsPath: "/l.json", outDir: OUT }, deps(fs));
      expect(out.exitCode).toBe(0);
      results.push({ text: fs.files.get(out.outPath!)!, lines: out.lines });
    }
    expect(results[1].text).toBe(results[0].text);
    expect(results[1].lines).toEqual(results[0].lines);
  });

  it("scoring-run.ts and scoring.ts never import the switch", () => {
    for (const f of ["scoring-run.ts", "scoring.ts"]) {
      const src = readFileSync(join(process.cwd(), "lib", f), "utf8");
      expect(src).not.toMatch(/SHOW_METRICS|metricsShown|TEST_SHOW_METRICS/);
    }
  });
});

describe("AC7: the run prints and saves the sha256 of its input files", () => {
  const LABELS = '[{"pmid":"7001","metrics":[]}]';
  const LABELS_SHA = "55dc4cf45af957a5cfbbd1114f45c4d0cb3bb2808494d1b7f72d461992ee9073";
  const PMIDS = '["10001","10002"]';
  const PMIDS_SHA = "97695c176c1d6d65165e80481b33396ab989d79e6468d92136799e1bdbfeada3";

  it("labels hash only: pmidsSha256 is null when --pmids is absent", async () => {
    const fs = new MemFs();
    fs.files.set("/l.json", LABELS);
    const out = await runMetricsScoring({ labelsPath: "/l.json", outDir: OUT }, deps(fs));
    const saved = JSON.parse(fs.files.get(out.outPath!)!);
    expect(saved.labelsSha256).toBe(LABELS_SHA);
    expect(saved.pmidsSha256).toBeNull();
    const text = out.lines.join("\n");
    expect(text).toContain(LABELS_SHA);
    expect(text).toMatch(/PMID list: none given/);
  });

  it("prints and saves both hashes when --pmids names a file", async () => {
    const fs = new MemFs();
    fs.files.set("/l.json", LABELS);
    fs.files.set("/p.json", PMIDS);
    const out = await runMetricsScoring({ labelsPath: "/l.json", pmidsPath: "/p.json", outDir: OUT }, deps(fs));
    const saved = JSON.parse(fs.files.get(out.outPath!)!);
    expect(saved.labelsSha256).toBe(LABELS_SHA);
    expect(saved.pmidsSha256).toBe(PMIDS_SHA);
    const text = out.lines.join("\n");
    expect(text).toContain(LABELS_SHA);
    expect(text).toContain(PMIDS_SHA);
  });

  it("a missing --pmids file is exit 3 and writes nothing", async () => {
    const fs = new MemFs();
    fs.files.set("/l.json", LABELS);
    const out = await runMetricsScoring({ labelsPath: "/l.json", pmidsPath: "/nope.json", outDir: OUT }, deps(fs));
    expect(out.exitCode).toBe(3);
    expect(out.outPath).toBeNull();
    expect(fs.written(OUT)).toEqual([]);
  });

  it("scores and the other saved fields are unchanged by the hashes", async () => {
    const fs = new MemFs();
    fs.files.set("/l.json", JSON.stringify(labels));
    const out = await runMetricsScoring({ labelsPath: "/l.json", outDir: OUT }, deps(fs));
    const { labelsSha256, pmidsSha256, ...rest } = JSON.parse(fs.files.get(out.outPath!)!);
    expect(labelsSha256).toMatch(/^[0-9a-f]{64}$/);
    expect(pmidsSha256).toBeNull();
    expect(rest.score).toMatchObject({ precision: 1, recall: 1, correct: 60, found: 60, labelled: 60, papers: 30, pass: true });
    expect(Object.keys(rest)).toEqual(["script", "date", "threshold", "missingPmids", "found", "score"]);
  });
});
