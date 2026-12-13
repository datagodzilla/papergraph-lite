import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import { findAddedCommits, realGitExec, repoPathOf } from "@/lib/admin/git";
import { loadResults } from "@/lib/admin/results";

const fixtures = path.join(path.dirname(fileURLToPath(import.meta.url)), "fixtures");
const temps: string[] = [];

/** Copy the named fixture files into a fresh folder. */
function folder(names: string[]): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "admin-results-"));
  temps.push(dir);
  for (const n of names) fs.copyFileSync(path.join(fixtures, n), path.join(dir, n));
  return dir;
}

const goodNames = [
  "score-search-2030-01-05T10-00-00Z.json",
  "score-search-2030-01-06T10-00-00Z-rescore.json",
  "score-rank-2030-02-01T10-00-00Z.json",
  "answers-summary-2030-04-01T10-00-00Z.json",
];
const exec = () => "abc1234\n";

afterEach(() => {
  for (const d of temps.splice(0)) fs.rmSync(d, { recursive: true, force: true });
});

describe("loadResults", () => {
  it("shows Not run as an empty section, never a zero row", () => {
    const out = loadResults({ dir: folder(goodNames), exec, ci: false });
    expect(out.metrics.rows).toEqual([]);
    expect(out.metrics.earlier).toBe(0);
  });

  it("marks a live run with unrated papers incomplete, with its unrated count", () => {
    const row = loadResults({ dir: folder(goodNames), exec, ci: false }).search.rows.find(
      (r) => r.file === "score-search-2030-01-05T10-00-00Z.json",
    );
    expect(row?.verdict).toBe("incomplete");
    expect(row?.numbers.unratedCount).toBe(2);
    expect(row?.numbers).toMatchObject({ hitAt5: 4, returned: 10, failed: 0, complete: false, hitsNeeded: 8, questions: 10 });
    expect(row?.rescoreOf).toBeUndefined();
  });

  it("links a re-score to its source and still renders without the source", () => {
    const withSource = loadResults({ dir: folder(goodNames), exec, ci: false }).search.rows;
    expect(withSource.map((r) => r.file)).toEqual([
      "score-search-2030-01-06T10-00-00Z-rescore.json",
      "score-search-2030-01-05T10-00-00Z.json",
    ]);
    expect(withSource[0].rescoreOf).toBe("score-search-2030-01-05T10-00-00Z.json");
    expect(withSource[0].verdict).toBe("pass");
    const alone = loadResults({
      dir: folder(["score-search-2030-01-06T10-00-00Z-rescore.json"]),
      exec,
      ci: false,
    }).search.rows;
    expect(alone).toHaveLength(1);
    expect(alone[0].rescoreOf).toBe("score-search-2030-01-05T10-00-00Z.json");
  });

  it("maps rank, metrics and answers rows to their D10 fields", () => {
    const dir = folder([...goodNames, "score-metrics-2030-03-01T10-00-00Z.json"]);
    const out = loadResults({ dir, exec, ci: false });
    expect(out.rank.rows[0]).toMatchObject({
      kind: "rank",
      date: "2030-02-01T10:00:00.000Z",
      commit: "abc1234",
      verdict: "pass",
      numbers: { meanMedcpt: 0.75, meanPubmed: 0.5, difference: 0.25, medianMs50: 1234, ndcgMarginThreshold: 0.05, speedThresholdMs: 15000 },
    });
    expect(out.metrics.rows[0]).toMatchObject({
      verdict: "fail",
      numbers: { precision: 0.9, recall: 0.6, precisionThreshold: 0.95, recallThreshold: 0.7 },
    });
    expect(out.answers.rows[0]).toMatchObject({
      date: "2030-04-01T10:00:00.000Z",
      verdict: "none",
      numbers: { modelId: "fake-model-id", total: 10, answered: 7 },
    });
  });

  it("keeps the newest 10 rows and counts the rest", () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "admin-results-"));
    temps.push(dir);
    const base = JSON.parse(fs.readFileSync(path.join(fixtures, "answers-summary-2030-04-01T10-00-00Z.json"), "utf8"));
    for (let i = 1; i <= 12; i++) {
      const day = String(i).padStart(2, "0");
      fs.writeFileSync(
        path.join(dir, `answers-summary-2031-01-${day}T10-00-00Z.json`),
        JSON.stringify({ ...base, startedAt: `2031-01-${day}T10:00:00.000Z` }),
      );
    }
    const section = loadResults({ dir, exec, ci: false }).answers;
    expect(section.rows).toHaveLength(10);
    expect(section.earlier).toBe(2);
    expect(section.rows[0].date).toBe("2031-01-12T10:00:00.000Z");
    expect(section.rows[9].date).toBe("2031-01-03T10:00:00.000Z");
  });

  it("keeps ties stable by file name", () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "admin-results-"));
    temps.push(dir);
    const base = fs.readFileSync(path.join(fixtures, "answers-summary-2030-04-01T10-00-00Z.json"), "utf8");
    fs.writeFileSync(path.join(dir, "answers-summary-b.json"), base);
    fs.writeFileSync(path.join(dir, "answers-summary-a.json"), base);
    const files = loadResults({ dir, exec, ci: false }).answers.rows.map((r) => r.file);
    expect(files).toEqual(["answers-summary-a.json", "answers-summary-b.json"]);
  });

  it("copies only D10 fields", () => {
    const dir = folder([...goodNames, "score-metrics-2030-03-01T10-00-00Z.json"]);
    const json = JSON.stringify(loadResults({ dir, exec, ci: false }));
    for (const leaked of [
      "fake query",
      "Fake question",
      "Fake title",
      "Fake abstract",
      "Fake answer",
      "900000001",
      "900000003",
      '"query"',
      '"pmids"',
      '"question"',
      '"title"',
      '"abstract"',
    ]) {
      expect(json).not.toContain(leaked);
    }
  });

  it("ignores files of other kinds", () => {
    const dir = folder([
      ...goodNames,
      "rank-run-2030-02-01T09-00-00Z.json",
      "model-trial-2030-02-01T09-00-00Z.json",
      "answers-2030-04-01T10-00-00Z.json",
    ]);
    const out = loadResults({ dir, exec, ci: false });
    const files = Object.values(out).flatMap((s) => s.rows.map((r) => r.file));
    expect(files.sort()).toEqual([...goodNames].sort());
  });

  it("fails on a malformed file of a known kind, naming it", () => {
    const dir = folder(["score-metrics-2030-09-09T10-00-00Z.json"]);
    expect(() => loadResults({ dir, exec, ci: false })).toThrow("score-metrics-2030-09-09T10-00-00Z.json");
    expect(() => loadResults({ dir, exec, ci: false })).not.toThrow(dir);
  });

  it("fails on a file that lacks a D10 field, naming the file", () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "admin-results-"));
    temps.push(dir);
    fs.writeFileSync(path.join(dir, "score-rank-2030-05-05T10-00-00Z.json"), JSON.stringify({ date: "2030-05-05T10:00:00Z" }));
    expect(() => loadResults({ dir, exec, ci: false })).toThrow("score-rank-2030-05-05T10-00-00Z.json");
  });

  it("fails on a rank verdict that is neither PASS nor FAIL", () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "admin-results-"));
    temps.push(dir);
    const rank = JSON.parse(fs.readFileSync(path.join(fixtures, "score-rank-2030-02-01T10-00-00Z.json"), "utf8"));
    fs.writeFileSync(path.join(dir, "score-rank-2030-05-05T10-00-00Z.json"), JSON.stringify({ ...rank, verdict: "MAYBE" }));
    expect(() => loadResults({ dir, exec, ci: false })).toThrow("score-rank-2030-05-05T10-00-00Z.json");
  });

  it("fails in CI when a file has no adding commit, and gives null locally", () => {
    const dir = folder(goodNames);
    const noCommit = () => "";
    expect(() => loadResults({ dir, exec: noCommit, ci: true })).toThrow(/^[a-z-]+2030-[0-9T-]+Z(-rescore)?\.json: no adding commit/);
    const local = loadResults({ dir, exec: noCommit, ci: false });
    expect(local.search.rows.every((r) => r.commit === null)).toBe(true);
  });

  it("asks for the folder once, then falls back to the file's absolute path when the batch names no file", () => {
    const dir = folder(["answers-summary-2030-04-01T10-00-00Z.json"]);
    const seen: string[] = [];
    loadResults({
      dir,
      exec: (args) => {
        seen.push(args[args.length - 1]);
        return "abc1234";
      },
      ci: false,
    });
    // Final review I1: the batch call comes first (last arg: the folder); a stub that names no file triggers the
    // per-file fallback, which still passes the absolute path.
    expect(seen).toEqual([dir, path.join(dir, "answers-summary-2030-04-01T10-00-00Z.json")]);
  });
});

describe("loadResults looks up adding commits in one git call (final review I1)", () => {
  /** A fake git that answers the one folder-wide log call, in the real layout, for the files it is told about. */
  function batchGit(dir: string, hashes: Record<string, string>) {
    const calls: string[][] = [];
    const exec = (args: string[]): string => {
      calls.push(args);
      return Object.entries(hashes)
        .map(([name, hash]) => `${hash}\n\n${repoPathOf(path.join(dir, name))}\n`)
        .join("");
    };
    return { exec, calls };
  }

  it("calls git once for the folder, not once per file, and maps each file to its hash", () => {
    const dir = folder(goodNames);
    const hashes = Object.fromEntries(goodNames.map((n, i) => [n, `a00000${i}`]));
    const { exec: fake, calls } = batchGit(dir, hashes);
    const out = loadResults({ dir, exec: fake, ci: true });
    expect(calls).toHaveLength(1);
    expect(calls[0][calls[0].length - 1]).toBe(dir);
    const rows = Object.values(out).flatMap((s) => s.rows);
    expect(rows).toHaveLength(goodNames.length);
    for (const r of rows) expect(r.commit, r.file).toBe(hashes[r.file]);
  });

  it("a file absent from the batch output has no commit locally, and throws by base name in CI", () => {
    const dir = folder(goodNames);
    const present = Object.fromEntries(goodNames.slice(1).map((n) => [n, "b111111"]));
    const { exec: fake, calls } = batchGit(dir, present);
    const local = loadResults({ dir, exec: fake, ci: false });
    const rows = Object.values(local).flatMap((s) => s.rows);
    expect(rows.find((r) => r.file === goodNames[0])?.commit).toBeNull();
    expect(rows.filter((r) => r.file !== goodNames[0]).every((r) => r.commit === "b111111")).toBe(true);
    expect(calls).toHaveLength(1);
    expect(() => loadResults({ dir, exec: fake, ci: true })).toThrow(`${goodNames[0]}: no adding commit`);
  });
});

describe("thresholds and folders", () => {
  function withEdit(name: string, edit: (j: Record<string, unknown>) => void): string {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "admin-results-"));
    temps.push(dir);
    const j = JSON.parse(fs.readFileSync(path.join(fixtures, name), "utf8"));
    edit(j);
    fs.writeFileSync(path.join(dir, name), JSON.stringify(j));
    return dir;
  }

  it("fails when a search file lacks threshold.hits or threshold.questions", () => {
    const n = "score-search-2030-01-05T10-00-00Z.json";
    for (const key of ["hits", "questions"]) {
      const dir = withEdit(n, (j) => delete (j.threshold as Record<string, unknown>)[key]);
      expect(() => loadResults({ dir, exec, ci: false })).toThrow(n);
    }
  });

  it("fails when a rank file lacks a threshold or has a wrongly typed one", () => {
    const n = "score-rank-2030-02-01T10-00-00Z.json";
    const a = withEdit(n, (j) => delete (j.thresholds as Record<string, unknown>).ndcgMargin);
    expect(() => loadResults({ dir: a, exec, ci: false })).toThrow(n);
    const b = withEdit(n, (j) => ((j.thresholds as Record<string, unknown>).speedMedianMs = "15000"));
    expect(() => loadResults({ dir: b, exec, ci: false })).toThrow(n);
  });

  it("names only eval/results when the folder is missing", () => {
    const missing = path.join(os.tmpdir(), "admin-results-does-not-exist-xyz");
    let message = "";
    try {
      loadResults({ dir: missing, exec, ci: false });
    } catch (e) {
      message = (e as Error).message;
    }
    expect(message).toBe("Cannot read eval/results: folder not found");
    expect(message).not.toContain(missing);
  });

  it("treats an empty folder as Not run for every kind", () => {
    const out = loadResults({ dir: folder([]), exec, ci: false });
    for (const kind of ["search", "rank", "metrics", "answers"] as const) {
      expect(out[kind].rows).toEqual([]);
      expect(out[kind].earlier).toBe(0);
    }
  });
});

describe("committed eval/results", () => {
  it("reads every committed eval/results file", () => {
    const dir = path.resolve(fixtures, "../../../../eval/results");
    const out = loadResults({ dir, exec: realGitExec, ci: false });
    const onDisk = (prefix: string) => fs.readdirSync(dir).some((f) => f.startsWith(prefix) && f.endsWith(".json"));
    if (onDisk("score-search-")) expect(out.search.rows.length).toBeGreaterThan(0);
    if (onDisk("score-rank-")) expect(out.rank.rows.length).toBeGreaterThan(0);
    if (onDisk("score-metrics-")) expect(out.metrics.rows.length).toBeGreaterThan(0);
    if (onDisk("answers-summary-")) expect(out.answers.rows.length).toBeGreaterThan(0);
    expect(out.search.rows.some((r) => r.verdict === "incomplete")).toBe(true);
  });

  it("the batched git lookup finds the adding commit of every committed results file, so no per-file fallback runs (M4-RR1)", () => {
    const dir = path.resolve(fixtures, "../../../../eval/results");
    const tracked = realGitExec(["ls-files", "--", dir])
      .split("\n")
      .map((l) => l.trim())
      .filter((l) => l.endsWith(".json"));
    expect(tracked.length).toBeGreaterThan(0);
    const added = findAddedCommits(dir, realGitExec);
    for (const f of tracked) expect(added.get(f), f).toMatch(/^[0-9a-f]{7,40}$/);
  });
});
