// SPEC-010 D2 / AC1: the frozen test-set picker. Synthetic PMIDs, a fake PubMed and an in-memory file system only.
import { describe, expect, it } from "vitest";

import { PubmedUnavailableError } from "@/lib/pubmed/client";
import { RETMAX } from "@/lib/config";
import { runPickTestPmids, PICK_BATCH, PICK_FILTER, type PickDeps } from "@/lib/pick-test-pmids";
import type { FsLike } from "@/lib/scoring-run";

const qid = (i: number) => `Q${String(i).padStart(2, "0")}`;
const pm = (q: number, k: number) => String(1000 * q + k);

function memFs(files: Record<string, string>): FsLike & { files: Record<string, string>; writes: string[] } {
  const writes: string[] = [];
  return {
    files,
    writes,
    async readTextIfExists(p) {
      return p in files ? files[p] : null;
    },
    async writeText(p, text) {
      writes.push(p);
      files[p] = text;
    },
  };
}

type Run = { questionId: string; status: string; query: string; pmids: string[] };
const run = (q: number, ks: number[], status = "ok"): Run => ({
  questionId: qid(q),
  status,
  query: "x",
  pmids: ks.map((k) => pm(q, k)),
});
/** Ten questions with PMIDs 1..8 each, listed in the order given (default Q01..Q10). */
const tenRuns = (order: number[] = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]): Run[] => order.map((q) => run(q, [1, 2, 3, 4, 5, 6, 7, 8]));

const range10 = (k: number) => Array.from({ length: 10 }, (_, i) => pm(i + 1, k)); // rank k of Q01..Q10

const SEARCH = "/r/score-search-fake.json";
const DEV = "/e/dev.json";
const OUT = "/e/out.json";

function setup(opts: {
  runs?: Run[];
  dev?: unknown;
  search?: string;
  kept?: (pmid: string) => boolean;
  fail?: boolean;
  existing?: boolean;
}) {
  const fs = memFs({
    [SEARCH]: opts.search ?? JSON.stringify({ runs: opts.runs ?? tenRuns(), extra: "ignored" }),
    [DEV]: JSON.stringify(opts.dev ?? []),
    ...(opts.existing ? { [OUT]: "old" } : {}),
  });
  const terms: string[] = [];
  const kept = opts.kept ?? (() => true);
  const deps: PickDeps = {
    fs,
    now: () => new Date("2026-12-04T10:00:00Z"),
    client: {
      async searchTerm(term: string) {
        terms.push(term);
        if (opts.fail) throw new PubmedUnavailableError("down");
        // Reply in reverse order, as PubMed may: the script must still keep the saved order.
        return [...term.matchAll(/(\d+)\[uid\]/g)].map((m) => m[1]).filter(kept).reverse();
      },
    },
  };
  const go = (extra: Partial<{ total: number; force: boolean; excludePmidsPaths: string[] }> = {}) =>
    runPickTestPmids({ searchPath: SEARCH, devLabelsPath: DEV, outPath: OUT, total: 30, force: false, excludePmidsPaths: [], ...extra }, deps);
  return { fs, terms, go };
}
const written = (fs: { files: Record<string, string> }) => JSON.parse(fs.files[OUT]);

describe("runPickTestPmids", () => {
  it("picks 30 round-robin (rank 1 of Q01..Q10, then rank 2, ...) and writes only the allowed keys", async () => {
    const { fs, go } = setup({});
    const out = await go();
    expect(out.exitCode).toBe(0);
    expect(out.outPath).toBe(OUT);
    const f = written(fs);
    expect(Object.keys(f)).toEqual(["source", "query", "order", "total", "questions", "pmids"]);
    expect(f.source).toBe("score-search-fake.json");
    expect(f.query).toBe(PICK_FILTER);
    expect(f.query).toContain("<pmid>[uid] AND hasabstract AND (ratio[tiab] OR AUC[tiab]");
    expect(f.order).toBe("round-robin");
    expect(f.total).toBe(30);
    expect("perQuestion" in f).toBe(false);
    expect(f.questions).toHaveLength(10);
    expect(f.questions[0]).toEqual({ id: "Q01", pmids: [pm(1, 1), pm(1, 2), pm(1, 3)] });
    for (const q of f.questions) expect(Object.keys(q)).toEqual(["id", "pmids"]);
    expect(f.pmids).toHaveLength(30);
    expect(f.pmids.slice(0, 12)).toEqual([...range10(1), ...range10(2).slice(0, 2)]);
    expect(fs.files[OUT].endsWith("}\n")).toBe(true);
    expect(fs.files[OUT]).toContain('\n  "source"');
  });

  it("takes questions in questionId order, whatever the order in the file", async () => {
    const { fs, go } = setup({ runs: tenRuns([10, 3, 1, 2, 9, 8, 7, 6, 5, 4]) });
    await go();
    expect(written(fs).questions.map((q: { id: string }) => q.id)).toEqual(Array.from({ length: 10 }, (_, i) => qid(i + 1)));
  });

  it("skips PMIDs in the development set and reads nothing else from it", async () => {
    const dev = [{ pmid: pm(1, 1), secret: "TEXT", values: [1] }, { pmid: pm(1, 3) }];
    const { fs, terms, go } = setup({ dev });
    const out = await go();
    expect(written(fs).questions[0].pmids).toEqual([pm(1, 2), pm(1, 4), pm(1, 5)]);
    expect(terms.join(" ")).not.toContain(pm(1, 1));
    expect(JSON.stringify(out.lines)).not.toContain("TEXT");
    expect(fs.files[OUT]).not.toContain("TEXT");
  });

  it("skips a PMID already picked for an earlier question", async () => {
    const runs = tenRuns();
    runs[1] = { ...runs[1], pmids: [pm(1, 1), ...runs[1].pmids] }; // Q02 starts with a PMID Q01 picked
    const { fs, go } = setup({ runs });
    await go();
    const f = written(fs);
    expect(f.questions[1].pmids).toEqual([pm(2, 1), pm(2, 2), pm(2, 3)]);
    expect(new Set(f.pmids).size).toBe(30);
  });

  it("applies the filter: dropped PMIDs are replaced by the next ones in saved order", async () => {
    const drop = new Set([pm(1, 1), pm(1, 3), pm(1, 4)]);
    const { fs, terms, go } = setup({ kept: (p) => !drop.has(p) });
    await go();
    expect(written(fs).questions[0].pmids).toEqual([pm(1, 2), pm(1, 5), pm(1, 6)]);
    expect(terms[0]).toContain("hasabstract AND (ratio[tiab] OR AUC[tiab] OR AUROC[tiab]");
    expect(terms[0]).toContain('"area under"[tiab]');
    expect(terms[0]).toMatch(/^\(\d+\[uid\]( OR \d+\[uid\])*\) AND hasabstract/);
  });

  it("honours --total", async () => {
    const { fs, go } = setup({});
    await go({ total: 25 });
    const f = written(fs);
    expect(f.total).toBe(25);
    expect(f.pmids).toHaveLength(25);
    expect(f.pmids.slice(20)).toEqual([pm(1, 3), pm(2, 3), pm(3, 3), pm(4, 3), pm(5, 3)]);
  });

  it("passes over a short question: Q02 has 3 PMIDs and 2 pass, so Q01 gives a 4th", async () => {
    const runs = tenRuns();
    runs[1] = run(2, [1, 2, 3]);
    const { fs, go } = setup({ runs, kept: (p) => p !== pm(2, 3) });
    expect((await go()).exitCode).toBe(0);
    const f = written(fs);
    expect(f.questions[1].pmids).toEqual([pm(2, 1), pm(2, 2)]);
    expect(f.questions[0].pmids).toHaveLength(4);
    expect(f.pmids).toHaveLength(30);
  });

  it("a skipped PMID does not use up the question's turn: it moves to its next PMID in the same round", async () => {
    const { fs, go } = setup({ dev: [{ pmid: pm(1, 1) }], kept: (p) => p !== pm(2, 1) });
    await go();
    const f = written(fs);
    expect(f.pmids.slice(0, 3)).toEqual([pm(1, 2), pm(2, 2), pm(3, 1)]);
    expect(f.questions[0].pmids.slice(0, 2)).toEqual([pm(1, 2), pm(1, 3)]);
  });

  it("stops mid-round once --total is reached, and lists each question's picks in pick order", async () => {
    const { fs, go } = setup({});
    await go({ total: 13 });
    const f = written(fs);
    expect(f.pmids).toHaveLength(13);
    expect(f.pmids.slice(10)).toEqual([pm(1, 2), pm(2, 2), pm(3, 2)]);
    expect(f.questions[3].pmids).toEqual([pm(4, 1)]);
    expect(f.questions[0].pmids).toEqual([pm(1, 1), pm(1, 2)]);
  });

  it("exits 2 and writes nothing when fewer than --total PMIDs can be kept", async () => {
    const { fs, go } = setup({ kept: (p) => !p.startsWith("4") });
    const out = await go({ total: 72 }); // 9 questions x 8 PMIDs = 72 is reachable, 73 below is not
    expect(out.exitCode).toBe(0);
    const bad = await setup({ kept: (p) => !p.startsWith("4") }).go({ total: 73 });
    expect(bad.exitCode).toBe(2);
    expect(bad.outPath).toBeNull();
    expect(bad.lines.join("\n")).toMatch(/72 of 73/);
    const { fs: fs2, go: go2 } = setup({ kept: () => false });
    const none = await go2();
    expect(none.exitCode).toBe(2);
    expect(none.lines.join("\n")).toMatch(/0 of 30/);
    expect(fs2.writes).toEqual([]);
    expect(fs.writes).toHaveLength(1);
  });

  it("uses the PMIDs of a run whose status is not ok", async () => {
    const runs = tenRuns();
    runs[4] = run(5, [1, 2, 3, 4], "error");
    const { fs, go } = setup({ runs });
    expect((await go()).exitCode).toBe(0);
    expect(written(fs).questions[4].pmids).toEqual([pm(5, 1), pm(5, 2), pm(5, 3)]);
  });

  it("passes over a non-ok run with no PMIDs", async () => {
    const runs = tenRuns();
    runs[4] = run(5, [], "error");
    const { fs, go } = setup({ runs });
    expect((await go()).exitCode).toBe(0);
    const f = written(fs);
    expect(f.questions[4].pmids).toEqual([]);
    expect(f.pmids).toHaveLength(30);
  });

  it("prints counts per question and the output path, PMIDs only", async () => {
    const { go } = setup({});
    const out = await go();
    const text = out.lines.join("\n");
    expect(text).toMatch(/Q01.*3/);
    expect(text).toContain(OUT);
  });

  describe("invalid input exits 3 and writes nothing", () => {
    const bad: [string, Parameters<typeof setup>[0]][] = [
      ["search file is not JSON", { search: "{nope" }],
      ["search file has no runs", { search: JSON.stringify({ questionSet: {} }) }],
      ["a run has no pmids list", { search: JSON.stringify({ runs: [{ questionId: "Q01", status: "ok", query: "", pmids: "1" }] }) }],
      ["a run has a non-numeric PMID", { search: JSON.stringify({ runs: [{ questionId: "Q01", status: "ok", query: "", pmids: ["abc"] }] }) }],
      ["a question appears twice", { runs: [run(1, [1]), run(1, [2])] }],
      ["dev labels is not an array", { dev: { pmid: "1" } }],
      ["a dev label has no pmid", { dev: [{ value: 1 }] }],
      ["a dev pmid is not digits", { dev: [{ pmid: "x1" }] }],
    ];
    for (const [name, o] of bad) {
      it(name, async () => {
        const { fs, go } = setup(o);
        const out = await go();
        expect(out.exitCode).toBe(3);
        expect(out.outPath).toBeNull();
        expect(fs.writes).toEqual([]);
      });
    }

    it("missing search file", async () => {
      const { fs, go } = setup({});
      delete fs.files[SEARCH];
      expect((await go()).exitCode).toBe(3);
      expect(fs.writes).toEqual([]);
    });

    it("missing dev labels file", async () => {
      const { fs, go } = setup({});
      delete fs.files[DEV];
      expect((await go()).exitCode).toBe(3);
      expect(fs.writes).toEqual([]);
    });

    it("PubMed fails", async () => {
      const { fs, go } = setup({ fail: true });
      const out = await go();
      expect(out.exitCode).toBe(3);
      expect(out.lines.join("\n")).not.toContain("down");
      expect(fs.writes).toEqual([]);
    });
  });

  it("refuses to overwrite an existing file without --force, before asking PubMed", async () => {
    const { fs, terms, go } = setup({ existing: true });
    const out = await go();
    expect(out.exitCode).toBe(3);
    expect(out.lines.join("\n")).toContain("--force");
    expect(fs.files[OUT]).toBe("old");
    expect(terms).toEqual([]);
  });

  it("overwrites with --force", async () => {
    const { fs, go } = setup({ existing: true });
    expect((await go({ force: true })).exitCode).toBe(0);
    expect(written(fs).pmids).toHaveLength(30);
  });

  // SPEC-011 D6: --exclude-pmids skips the PMIDs of earlier frozen lists, like development labels.
  describe("exclude files (SPEC-011 D6)", () => {
    const EX1 = "/e/frozen/metric_test_pmids.json";
    const EX2 = "/e/frozen/other_pmids.json";
    const frozen = (pmids: unknown) => JSON.stringify({ source: "s.json", query: "q", order: "round-robin", total: 2, questions: [], pmids });

    it("skips an excluded PMID without using up a round, and never asks PubMed about it", async () => {
      const { fs, terms, go } = setup({});
      fs.files[EX1] = frozen([pm(1, 1), pm(2, 1)]);
      const out = await go({ excludePmidsPaths: [EX1] });
      expect(out.exitCode).toBe(0);
      const f = written(fs);
      expect(f.pmids.slice(0, 3)).toEqual([pm(1, 2), pm(2, 2), pm(3, 1)]);
      expect(f.questions[0].pmids.slice(0, 2)).toEqual([pm(1, 2), pm(1, 3)]);
      expect(terms.join(" ")).not.toContain(`${pm(1, 1)}[uid]`);
      expect(terms.join(" ")).not.toContain(`${pm(2, 1)}[uid]`);
      expect(f.pmids).toHaveLength(30);
    });

    it("applies two exclude files together and records both in order", async () => {
      const { fs, go } = setup({});
      fs.files[EX1] = frozen([pm(1, 1)]);
      fs.files[EX2] = frozen([pm(1, 2), pm(1, 3)]);
      await go({ excludePmidsPaths: [EX1, EX2] });
      const f = written(fs);
      expect(f.questions[0].pmids.slice(0, 2)).toEqual([pm(1, 4), pm(1, 5)]);
      expect(f.excluded).toEqual([
        { file: "metric_test_pmids.json", count: 1 },
        { file: "other_pmids.json", count: 2 },
      ]);
      expect(Object.keys(f)).toEqual(["source", "query", "order", "total", "questions", "pmids", "excluded"]);
    });

    it("accepts an excluded PMID that is also a development PMID", async () => {
      const { fs, go } = setup({ dev: [{ pmid: pm(1, 1) }] });
      fs.files[EX1] = frozen([pm(1, 1), pm(1, 2)]);
      expect((await go({ excludePmidsPaths: [EX1] })).exitCode).toBe(0);
      expect(written(fs).questions[0].pmids.slice(0, 2)).toEqual([pm(1, 3), pm(1, 4)]);
    });

    it("keeps out every PMID of the three development sets (SPEC-031 AC6)", async () => {
      const devSet = [pm(1, 1), pm(2, 1)]; // A: the dev labels file
      const second = [pm(3, 1), pm(4, 1)]; // B: first frozen test list
      const third = [pm(5, 1), pm(6, 1)]; // C: second frozen test list
      const { fs, terms, go } = setup({ dev: devSet.map((pmid) => ({ pmid })) });
      fs.files[EX1] = frozen(second);
      fs.files[EX2] = frozen(third);
      const out = await go({ excludePmidsPaths: [EX1, EX2] });
      expect(out.exitCode).toBe(0);
      const f = written(fs);
      expect(f.pmids).toHaveLength(30);
      const banned = new Set([...devSet, ...second, ...third]);
      for (const p of f.pmids) expect(banned.has(p)).toBe(false);
      for (const p of banned) expect(terms.join(" ")).not.toContain(`${p}[uid]`);
    });

    it("prints one Skipped line per exclude file, before the Picked line", async () => {
      const { fs, go } = setup({});
      fs.files[EX1] = frozen([pm(1, 1)]);
      fs.files[EX2] = frozen([pm(1, 2), pm(1, 3)]);
      const lines = (await go({ excludePmidsPaths: [EX1, EX2] })).lines;
      const i = lines.indexOf("Skipped 1 PMIDs from metric_test_pmids.json.");
      expect(i).toBeGreaterThan(-1);
      expect(lines[i + 1]).toBe("Skipped 2 PMIDs from other_pmids.json.");
      expect(lines[i + 2]).toMatch(/^Picked 30 PMIDs/);
    });

    it("without the flag: no excluded field, no Skipped line, and the file is what it was before the option", async () => {
      const { fs, go } = setup({});
      const out = await go();
      const f = written(fs);
      expect("excluded" in f).toBe(false);
      expect(Object.keys(f)).toEqual(["source", "query", "order", "total", "questions", "pmids"]);
      expect(out.lines.join("\n")).not.toContain("Skipped");
      const { fs: fs2, go: go2 } = setup({});
      await go2({ excludePmidsPaths: [] });
      expect(fs2.files[OUT]).toBe(fs.files[OUT]);
    });

    describe("an unusable exclude file exits 3 and writes nothing", () => {
      const bad: [string, string | undefined][] = [
        ["missing", undefined],
        ["not JSON", "{nope"],
        ["no pmids array", JSON.stringify({ pmids: "1" })],
        ["no pmids key", JSON.stringify({ questions: [] })],
        ["a non-digit entry", frozen(["12", "x3"])],
        ["a number entry", frozen([12])],
      ];
      for (const [name, content] of bad) {
        it(name, async () => {
          const { fs, terms, go } = setup({});
          if (content !== undefined) fs.files[EX1] = content;
          const out = await go({ excludePmidsPaths: [EX1] });
          expect(out.exitCode).toBe(3);
          expect(out.outPath).toBeNull();
          expect(out.lines[0]).toMatch(/^Cannot pick: /);
          expect(fs.writes).toEqual([]);
          expect(terms).toEqual([]);
        });
      }
    });
  });

  describe("batching across several esearch calls", () => {
    const longRun = (): Run => ({ questionId: "Q01", status: "ok", query: "x", pmids: Array.from({ length: 45 }, (_, i) => String(5000 + i)) });
    const uidCount = (t: string) => (t.match(/\[uid\]/g) ?? []).length;

    it("never puts more PMIDs in one search than PubMed returns at most (BATCH <= RETMAX)", async () => {
      expect(PICK_BATCH).toBeLessThanOrEqual(RETMAX);
      const { terms, go } = setup({ runs: [longRun()], kept: () => false });
      await go({ total: 3 });
      expect(terms.length).toBeGreaterThan(1);
      for (const t of terms) expect(uidCount(t)).toBeLessThanOrEqual(RETMAX);
    });

    it("keeps saved order across batch boundaries when the first batch has no keepers", async () => {
      const keepers = new Set(["5024", "5020", "5041"]); // two in batch 2, one in batch 3
      const { fs, terms, go } = setup({ runs: [longRun()], kept: (p) => keepers.has(p) });
      expect((await go({ total: 3 })).exitCode).toBe(0);
      expect(written(fs).questions[0].pmids).toEqual(["5020", "5024", "5041"]);
      expect(terms).toHaveLength(3);
    });

    it("stops asking once enough are kept: batch 3 is not requested", async () => {
      const keepers = new Set(["5030", "5025", "5021"]);
      const { fs, terms, go } = setup({ runs: [longRun()], kept: (p) => keepers.has(p) });
      await go({ total: 3 });
      expect(written(fs).questions[0].pmids).toEqual(["5021", "5025", "5030"]);
      expect(terms).toHaveLength(2);
      expect(terms.join(" ")).not.toContain("5040[uid]");
    });
  });
});
