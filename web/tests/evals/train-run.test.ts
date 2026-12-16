// SPEC-033 D1, D3, D5 (M5 Task 5): `train:metric-scorer` fetches the development records once, trains the scorer,
// scores three held-out rotations and writes the final weights. Fake client, fake files, synthetic PMIDs and
// abstracts only. No sentence, title or abstract may reach a saved file.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";

import { loadResults } from "@/lib/admin/results";

import { runTrainMetricScorer } from "@/lib/train-run";
import type { FsLike, RunDeps } from "@/lib/scoring-run";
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
const NOW = new Date("2026-12-16T10:20:30.456Z");
const OUT = "/out";
const WEIGHTS = "/w/weights.json";
const LABELS: [string, string, string] = ["/l/dev1.json", "/l/dev2.json", "/l/dev3.json"];
const TEST4 = "/t/pmids.json";
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const pmidOf = (set: number, i: number) => String(90000000 + set * 100 + i + 1);

type Kind = "hr" | "or";
// The interval must contain the value, or the ratio check drops it.
const sentence = (kind: Kind, v: string) => {
  const ci = `(95% CI ${(Number(v) - 0.2).toFixed(2)}-${(Number(v) + 0.2).toFixed(2)})`;
  return kind === "hr" ? `The hazard ratio was ${v} ${ci}.` : `The odds ratio was ${v} ${ci}.`;
};
const value = (i: number) => (0.5 + i / 100).toFixed(2);

interface Paper {
  pmid: string;
  kind: Kind;
  v: string;
}
/** 30 papers per set; `kindOf` says which kind each paper reports. */
function setOf(set: number, kindOf: (i: number) => Kind): Paper[] {
  return range(30).map((i) => ({ pmid: pmidOf(set, i), kind: kindOf(i), v: value(i) }));
}
const labelsOf = (papers: Paper[], extra = false) =>
  papers.map((p) => ({
    pmid: p.pmid,
    metrics: [
      { kind: p.kind, value: Number(p.v), unit: null },
      ...(extra ? [{ kind: "n", value: 98765, unit: null }] : []),
    ],
  }));
const recordOf = (p: Paper): PubmedRecord => ({
  pmid: p.pmid,
  title: "Synthetic title",
  titleSource: "article",
  abstract: [{ label: "RESULTS", text: sentence(p.kind, p.v) }],
  mesh: [],
  keywords: [],
  articleTypes: [],
  journal: "Synthetic Journal",
  year: 2026,
  retracted: false,
});

function setup(sets: Paper[][], opts: { extra?: boolean; drop?: string[]; fail?: boolean; test4?: unknown } = {}) {
  const fs = new MemFs();
  sets.forEach((s, k) => fs.files.set(LABELS[k], JSON.stringify(labelsOf(s, opts.extra))));
  fs.files.set(TEST4, JSON.stringify(opts.test4 ?? { pmids: ["90009001", "90009002"] }));
  const calls: string[][] = [];
  const records = sets.flat().filter((p) => !(opts.drop ?? []).includes(p.pmid)).map(recordOf);
  const deps: RunDeps = {
    fs,
    now: () => NOW,
    client: {
      search: async () => {
        throw new Error("search must not be called");
      },
      fetchRecords: async (pmids: string[]) => {
        calls.push([...pmids]);
        if (opts.fail) throw new Error("network down");
        return records.filter((r) => pmids.includes(r.pmid));
      },
    } as unknown as RunDeps["client"],
  };
  return { fs, deps, calls };
}
const run = (deps: RunDeps, labelsPaths = LABELS) =>
  runTrainMetricScorer({ labelsPaths, test4PmidsPath: TEST4, outDir: OUT, weightsPath: WEIGHTS }, deps);
const strings = (x: unknown): string[] =>
  typeof x === "string" ? [x] : Array.isArray(x) ? x.flatMap(strings) : x && typeof x === "object" ? Object.values(x).flatMap(strings) : [];
const mixed = (i: number): Kind => (i % 2 === 0 ? "hr" : "or");
const mixedSets = () => [setOf(0, mixed), setOf(1, mixed), setOf(2, mixed)];

describe("runTrainMetricScorer: guards", () => {
  it("refuses a labels path that contains test4, with no fetch and no file", async () => {
    const { fs, deps, calls } = setup(mixedSets());
    const out = await run(deps, ["/l/dev1.json", "/l/metric_labels_test4.json", "/l/dev3.json"]);
    expect(out.exitCode).toBe(3);
    expect(out.outPath).toBeNull();
    expect(calls).toHaveLength(0);
    expect(fs.written(OUT)).toHaveLength(0);
    expect(fs.files.has(WEIGHTS)).toBe(false);
  });

  it("refuses a development label PMID that is in the test4 list, without printing it", async () => {
    const sets = mixedSets();
    const { fs, deps, calls } = setup(sets, { test4: { pmids: ["90009001", sets[1][4].pmid] } });
    const out = await run(deps);
    expect(out.exitCode).toBe(3);
    expect(calls).toHaveLength(0);
    expect(fs.written(OUT)).toHaveLength(0);
    expect(fs.files.has(WEIGHTS)).toBe(false);
    expect(out.lines.join("\n")).not.toContain(sets[1][4].pmid);
    expect(out.lines.join("\n")).not.toContain("90009001");
  });

  it("refuses a missing or unreadable test4 list", async () => {
    const { fs, deps, calls } = setup(mixedSets());
    fs.files.delete(TEST4);
    expect((await run(deps)).exitCode).toBe(3);
    fs.files.set(TEST4, "not json");
    expect((await run(deps)).exitCode).toBe(3);
    expect(calls).toHaveLength(0);
  });

  it("refuses a PMID that is in two development sets", async () => {
    const sets = mixedSets();
    sets[2][0] = { ...sets[2][0], pmid: sets[0][3].pmid };
    const { fs, deps, calls } = setup(sets);
    const out = await run(deps);
    expect(out.exitCode).toBe(3);
    expect(calls).toHaveLength(0);
    expect(fs.written(OUT)).toHaveLength(0);
  });

  it("refuses a missing labels file", async () => {
    const { fs, deps } = setup(mixedSets());
    fs.files.delete(LABELS[1]);
    const out = await run(deps);
    expect(out.exitCode).toBe(3);
    expect(fs.written(OUT)).toHaveLength(0);
  });

  it("PubMed unreachable is exit 3 and writes nothing", async () => {
    const { fs, deps } = setup(mixedSets(), { fail: true });
    const out = await run(deps);
    expect(out.exitCode).toBe(3);
    expect(out.outPath).toBeNull();
    expect(fs.written(OUT)).toHaveLength(0);
    expect(fs.files.has(WEIGHTS)).toBe(false);
  });
});

describe("runTrainMetricScorer: the run", () => {
  it("fetches all 90 development PMIDs once, and writes three held-out files and the weights", async () => {
    const sets = mixedSets();
    const { fs, deps, calls } = setup(sets);
    await run(deps);
    expect(calls).toHaveLength(1);
    expect([...calls[0]].sort()).toEqual(sets.flat().map((p) => p.pmid).sort());
    const stamp = "2026-12-16T10-20-30Z";
    expect(fs.written(OUT).sort()).toEqual(
      ["dev1", "dev2", "dev3"].map((d) => `${OUT}/train-metrics-heldout-${d}-${stamp}.json`),
    );
    const names = ["dev1", "dev2", "dev3"];
    names.forEach((d, k) => {
      const r = JSON.parse(fs.files.get(`${OUT}/train-metrics-heldout-${d}-${stamp}.json`)!);
      expect(r.source).toBe("heldout");
      expect(r.heldOut).toBe(d);
      expect(r.trainedOn).toEqual(names.filter((n) => n !== d));
      expect(r.weightsSha256).toMatch(/^[0-9a-f]{64}$/);
      expect(r.labelsSha256).toMatch(/^[0-9a-f]{64}$/);
      expect(r.labelsSha256).not.toBe("");
      expect(Array.isArray(r.kindsFired)).toBe(true);
      expect(r.found.every((f: { pmid: string }) => sets[k].some((p) => p.pmid === f.pmid))).toBe(true);
    });
    const w = JSON.parse(fs.files.get(WEIGHTS)!);
    expect(w.version).toBe(1);
    expect(fs.files.get(WEIGHTS)!.endsWith("}\n")).toBe(true);
  });

  it("saves no text: only short strings", async () => {
    const { fs, deps } = setup(mixedSets());
    await run(deps);
    for (const [p, text] of fs.files) {
      if (!p.startsWith(OUT)) continue;
      for (const s of strings(JSON.parse(text))) expect(s.length).toBeLessThanOrEqual(64);
      expect(text).not.toContain("hazard");
      expect(text).not.toContain("Synthetic");
    }
  });

  it("scores each rotation with weights trained on the other two: a cue seen only in one set gives recall 0", async () => {
    // dev1 is the only set with hr papers, so the rotation that holds dev1 out never sees an hr example.
    const { fs, deps } = setup([setOf(0, () => "hr"), setOf(1, () => "or"), setOf(2, () => "or")]);
    const out = await run(deps);
    const r1 = JSON.parse(fs.files.get(`${OUT}/train-metrics-heldout-dev1-2026-12-16T10-20-30Z.json`)!);
    expect(r1.kindsFired).not.toContain("hr");
    expect(r1.score.recall).toBe(0);
    expect(r1.score.missed).toHaveLength(30);
    expect(out.exitCode).toBe(1);
  });

  it("reports coverage per kind: labelled values, and how many were listed as a candidate", async () => {
    const { fs, deps } = setup(mixedSets(), { extra: true });
    await run(deps);
    const r = JSON.parse(fs.files.get(`${OUT}/train-metrics-heldout-dev2-2026-12-16T10-20-30Z.json`)!);
    expect(Object.keys(r.coverage).sort()).toEqual(["auc", "follow_up", "hr", "n", "or", "rr"]);
    expect(r.coverage.hr).toEqual({ labelled: 15, listedAsCandidate: 15 });
    expect(r.coverage.or).toEqual({ labelled: 15, listedAsCandidate: 15 });
    expect(r.coverage.n).toEqual({ labelled: 30, listedAsCandidate: 0 });
    expect(r.coverage.auc).toEqual({ labelled: 0, listedAsCandidate: 0 });
  });

  it("exit 0 when every rotation meets precision 0.97 and recall 0.75; prints one line per rotation and the weights hash", async () => {
    const { fs, deps } = setup(mixedSets());
    const out = await run(deps);
    expect(out.exitCode).toBe(0);
    const text = out.lines.join("\n");
    for (const d of ["dev1", "dev2", "dev3"]) expect(text).toMatch(new RegExp(`${d}.*precision.*recall.*met`, "i"));
    const printed = /weights sha256: ([0-9a-f]{64})/i.exec(text);
    expect(printed).not.toBeNull();
    expect(fs.files.has(WEIGHTS)).toBe(true);
    expect(out.outPath).toBe(WEIGHTS);
  });

  it("exit 1 when a rotation misses the bar, and the files and weights are still written", async () => {
    const { fs, deps } = setup(mixedSets(), { extra: true }); // half of each paper's labels can never be found
    const out = await run(deps);
    expect(out.exitCode).toBe(1);
    expect(out.lines.join("\n")).toMatch(/missed/i);
    expect(fs.written(OUT)).toHaveLength(3);
    expect(fs.files.has(WEIGHTS)).toBe(true);
  });

  it("a labelled PMID PubMed does not return is exit 2, listed in each file, and its labels count as not found", async () => {
    const sets = mixedSets();
    const gone = sets[0][2].pmid;
    const { fs, deps } = setup(sets, { drop: [gone] });
    const out = await run(deps);
    expect(out.exitCode).toBe(2);
    const r = JSON.parse(fs.files.get(`${OUT}/train-metrics-heldout-dev1-2026-12-16T10-20-30Z.json`)!);
    expect(r.missingPmids).toEqual([gone]);
    expect(fs.written(OUT)).toHaveLength(3);
    expect(out.lines.join("\n")).toContain(gone);
  });

  it("held-out files are not read by the admin results loader", async () => {
    // dev1 is the only hr set, so rotation dev1 has null precision: the loader would throw if it parsed the file.
    const { fs: mem, deps } = setup([setOf(0, () => "hr"), setOf(1, () => "or"), setOf(2, () => "or")]);
    await run(deps);
    const names = mem.written(OUT).map((p) => path.basename(p));
    expect(names).toHaveLength(3);
    for (const n of names) {
      for (const prefix of ["score-search-", "score-rank-", "score-metrics-", "answers-summary-"]) expect(n.startsWith(prefix)).toBe(false);
    }
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "train-heldout-"));
    try {
      for (const p of mem.written(OUT)) fs.writeFileSync(path.join(dir, path.basename(p)), mem.files.get(p)!);
      const out = loadResults({ dir, exec: () => "abc1234\n", ci: false });
      expect(out.metrics.rows).toHaveLength(0);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
});
