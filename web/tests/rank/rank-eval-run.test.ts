// M3 Task 5 (SPEC-025 D8): the rank:sheet and score:rank command runs, with a fake file system and a fake PubMed
// client. Synthetic records only; nothing opens the network.
import path from "node:path";
import { describe, expect, it } from "vitest";

import { runRankMerge, runRankSheet, runScoreRank, type RankEvalDeps } from "@/lib/rank/rank-eval-run";
import type { PubmedRecord } from "@/lib/types";

const REPO = "/repo";
const SCRATCH = "/scratch";

function fakeFs(files: Record<string, string>) {
  const written: Record<string, string> = {};
  return {
    written,
    fs: {
      async readTextIfExists(p: string) {
        return files[p] ?? written[p] ?? null;
      },
      async writeText(p: string, text: string) {
        written[p] = text;
      },
    },
  };
}

function record(pmid: string): PubmedRecord {
  return {
    pmid,
    title: `Synthetic title ${pmid}`,
    titleSource: "article",
    abstract: [{ label: "RESULTS", text: `Synthetic abstract ${pmid}.` }],
    mesh: [],
    keywords: [],
    articleTypes: [],
    journal: "Invented Journal",
    year: 2024,
    retracted: false,
  };
}

const questions = Array.from({ length: 10 }, (_, i) => ({ id: `Q${String(i + 1).padStart(2, "0")}`, question: `Synthetic question ${i + 1}?` }));

/** Q01 ranks 50 papers in `ms`; Q02..Q10 have one paper each. */
function runFile(ms = 118_000, copyPass = true) {
  const top = Array.from({ length: 50 }, (_, i) => String(1000 + i));
  return {
    spec: "SPEC-025",
    script: "medcpt-live",
    date: "2026-12-12T16:50:16.000Z",
    model: { repo: "<repo>", revision: "<commit>", dtype: "q8" },
    copyCheck: { pass: copyPass, queries: [] },
    origins: [],
    blocked: [],
    modelBytes: 1,
    rankTimeoutS: 180,
    runs: questions.map((q, i) =>
      i === 0
        ? { questionId: q.id, status: "ok", query: "q", searchedAt: "t", pubmedTop: top, medcptOrder: [...top].reverse(), rankMs: ms }
        : { questionId: q.id, status: "ok", query: "q", searchedAt: "t", pubmedTop: [String(2000 + i)], medcptOrder: [String(2000 + i)], rankMs: 2_400 },
    ),
  };
}

function deps(files: Record<string, string>, fetched: string[][] = []) {
  const f = fakeFs(files);
  const d: RankEvalDeps = {
    fs: f.fs,
    client: {
      async fetchRecords(pmids: string[]) {
        fetched.push(pmids);
        return pmids.filter((p) => p !== "1049").map(record); // PubMed returns no record for 1049
      },
    },
    now: () => new Date("2026-12-12T18:00:00.000Z"),
  };
  return { d, written: f.written };
}

const RUN = "/repo/eval/results/rank-run-2026-12-12T16-50-16Z.json";
const QUESTIONS = "/repo/eval/questions.json";
const NO_RATINGS = "/repo/eval/no_ratings.json"; // an injected file holding []

describe("rank:sheet", () => {
  it("writes the sheet and a ratings template to the scratchpad, with the question and abstract text in the sheet only", async () => {
    const { d, written } = deps({ [RUN]: JSON.stringify(runFile()), [QUESTIONS]: JSON.stringify(questions), [NO_RATINGS]: "[]" });
    const out = await runRankSheet({ from: RUN, questionsPath: QUESTIONS, outDir: SCRATCH, repoRoot: REPO, ratedPath: NO_RATINGS }, d);
    expect(out.exitCode).toBe(0);
    const sheet = written[path.join(SCRATCH, "rank-sheet.md")];
    const template = JSON.parse(written[path.join(SCRATCH, "rank_ratings_template.json")]);
    expect(template).toHaveLength(20 + 9); // Q01: two disjoint top 10s; Q02..Q10: one paper each
    expect(template[0]).toEqual({ questionId: "Q01", pmid: expect.any(String), rating: null });
    expect(JSON.stringify(template)).not.toContain("Synthetic"); // ids only: safe to save into the repository
    expect(sheet).toContain("Synthetic question 1?");
    expect(sheet).toContain("Synthetic abstract 1000.");
    expect(sheet).toContain("PubMed returned no record"); // 1049, in MedCPT's top 10
    expect(sheet).not.toMatch(/MedCPT|PubMed's order|rank \d|score/i);
  });

  it("refuses an output folder inside the repository and writes nothing", async () => {
    const { d, written } = deps({ [RUN]: JSON.stringify(runFile()), [QUESTIONS]: JSON.stringify(questions), [NO_RATINGS]: "[]" });
    const out = await runRankSheet({ from: RUN, questionsPath: QUESTIONS, outDir: "/repo/eval", repoRoot: REPO, ratedPath: NO_RATINGS }, d);
    expect(out.exitCode).toBe(3);
    expect(out.lines.join("\n")).toMatch(/inside the repository/);
    expect(Object.keys(written)).toEqual([]);
  });
});

describe("rank:sheet with ratings already on file (SPEC-027 D5)", () => {
  const RATED = "/repo/eval/rank_relevance.json";
  it("writes a template with only unrated pairs, and fetches only those", async () => {
    const fetched: string[][] = [];
    const ratings = [1000, 1001, 2001].map((p) => ({ questionId: p === 2001 ? "Q02" : "Q01", pmid: String(p), rating: 1 }));
    const { d, written } = deps({ [RUN]: JSON.stringify(runFile()), [QUESTIONS]: JSON.stringify(questions), [RATED]: JSON.stringify(ratings) }, fetched);
    const out = await runRankSheet({ from: RUN, questionsPath: QUESTIONS, outDir: SCRATCH, repoRoot: REPO, ratedPath: RATED }, d);
    expect(out.exitCode).toBe(0);
    const template = JSON.parse(written[path.join(SCRATCH, "rank_ratings_template.json")]);
    expect(template).toHaveLength(29 - 3);
    const keys = template.map((t: { questionId: string; pmid: string }) => `${t.questionId}|${t.pmid}`);
    expect(keys).not.toContain("Q01|1000");
    expect(keys).not.toContain("Q02|2001");
    expect(fetched.flat()).not.toContain("1000");
    expect(written[path.join(SCRATCH, "rank-sheet.md")]).not.toContain("Synthetic abstract 1000.");
  });
});

describe("rank:sheet with a wrong rated file (SPEC-027 D5 fix)", () => {
  const RATED = "/repo/eval/rank_relevance.json";
  it("a missing rated file exits 3, names it relative to the repo, and writes nothing", async () => {
    const { d, written } = deps({ [RUN]: JSON.stringify(runFile()), [QUESTIONS]: JSON.stringify(questions) });
    const out = await runRankSheet({ from: RUN, questionsPath: QUESTIONS, outDir: SCRATCH, repoRoot: REPO, ratedPath: RATED }, d);
    expect(out.exitCode).toBe(3);
    expect(out.lines.join("\n")).toContain("eval/rank_relevance.json");
    expect(out.lines.join("\n")).not.toContain("/repo/");
    expect(Object.keys(written)).toEqual([]);
  });

  it("an invalid rated file exits 3 and writes nothing", async () => {
    const { d, written } = deps({ [RUN]: JSON.stringify(runFile()), [QUESTIONS]: JSON.stringify(questions), [RATED]: JSON.stringify([{ questionId: "Q01", pmid: "x", rating: 1 }]) });
    const out = await runRankSheet({ from: RUN, questionsPath: QUESTIONS, outDir: SCRATCH, repoRoot: REPO, ratedPath: RATED }, d);
    expect(out.exitCode).toBe(3);
    expect(Object.keys(written)).toEqual([]);
  });

  it("the sheet lists a pair whose existing rating is null", async () => {
    const ratings = [
      { questionId: "Q01", pmid: "1000", rating: null },
      { questionId: "Q01", pmid: "1001", rating: 2 },
    ];
    const { d, written } = deps({ [RUN]: JSON.stringify(runFile()), [QUESTIONS]: JSON.stringify(questions), [RATED]: JSON.stringify(ratings) });
    const out = await runRankSheet({ from: RUN, questionsPath: QUESTIONS, outDir: SCRATCH, repoRoot: REPO, ratedPath: RATED }, d);
    expect(out.exitCode).toBe(0);
    const keys = JSON.parse(written[path.join(SCRATCH, "rank_ratings_template.json")]).map((t: { questionId: string; pmid: string }) => `${t.questionId}|${t.pmid}`);
    expect(keys).toContain("Q01|1000");
    expect(keys).not.toContain("Q01|1001");
  });
});

describe("rank:merge", () => {
  const FROM = "/scratch/rank_ratings_template.json";
  const INTO = "/repo/eval/rank_relevance.json";
  const existing = [{ questionId: "Q90", pmid: "1", rating: 2 }];
  const run0 = (files: Record<string, string>) => deps(files);

  it("fills in a null entry already in the file", async () => {
    const f = run0({ [FROM]: JSON.stringify([{ questionId: "Q90", pmid: "2", rating: 1 }]), [INTO]: JSON.stringify([{ questionId: "Q90", pmid: "2", rating: null }, ...existing]) });
    const out = await runRankMerge({ from: FROM, into: INTO }, f.d);
    expect(out.exitCode).toBe(0);
    expect(JSON.parse(f.written[INTO])).toEqual([{ questionId: "Q90", pmid: "2", rating: 1 }, ...existing]);
  });

  it("writes the merged file and refuses an unrated entry", async () => {
    const added = [
      { questionId: "Q90", pmid: "2", rating: 0 },
      { questionId: "Q90", pmid: "3", rating: 1 },
    ];
    const ok = run0({ [FROM]: JSON.stringify(added), [INTO]: JSON.stringify(existing, null, 2) + "\n" });
    const out = await runRankMerge({ from: FROM, into: INTO }, ok.d);
    expect(out.exitCode).toBe(0);
    expect(ok.written[INTO]).toBe(JSON.stringify([...existing, ...added], null, 2) + "\n");

    const bad = run0({ [FROM]: JSON.stringify([...added, { questionId: "Q90", pmid: "4", rating: null }]), [INTO]: JSON.stringify(existing) });
    const refused = await runRankMerge({ from: FROM, into: INTO }, bad.d);
    expect(refused.exitCode).toBe(3);
    expect(refused.lines.join("\n")).toMatch(/Q90 4/);
    expect(Object.keys(bad.written)).toEqual([]);

    const dup = run0({ [FROM]: JSON.stringify([{ questionId: "Q90", pmid: "1", rating: 2 }]), [INTO]: JSON.stringify(existing) });
    expect((await runRankMerge({ from: FROM, into: INTO }, dup.d)).exitCode).toBe(3);
    expect(Object.keys(dup.written)).toEqual([]);
  });
});

describe("score:rank", () => {
  const RATINGS = "/repo/eval/rank_relevance.json";

  it("with no ratings file yet: INCOMPLETE (exit 2), and the result lists every unrated pair", async () => {
    const { d, written } = deps({ [RUN]: JSON.stringify(runFile()) });
    const out = await runScoreRank({ from: RUN, ratingsPath: RATINGS, outDir: "/repo/eval/results" }, d);
    expect(out.exitCode).toBe(2);
    const file = JSON.parse(written[out.outPath as string]);
    expect(file.verdict).toBe("INCOMPLETE");
    expect(file.unrated).toHaveLength(29);
    expect(out.outPath).toBe("/repo/eval/results/score-rank-2026-12-12T18-00-00Z.json");
  });

  it("all rated, MedCPT better but 118 s for 50 papers: FAIL (exit 1) on speed, with the numbers and inputs recorded", async () => {
    const run = runFile();
    const medTop = new Set(run.runs[0].medcptOrder.slice(0, 10));
    const ratings = [
      ...[...new Set([...run.runs[0].pubmedTop.slice(0, 10), ...medTop])].map((pmid) => ({ questionId: "Q01", pmid, rating: medTop.has(pmid) ? 2 : 0 })),
      ...run.runs.slice(1).map((r) => ({ questionId: r.questionId, pmid: r.pubmedTop[0], rating: 1 })),
    ];
    const { d, written } = deps({ [RUN]: JSON.stringify(run), [RATINGS]: JSON.stringify(ratings) });
    const out = await runScoreRank({ from: RUN, ratingsPath: RATINGS, outDir: "/repo/eval/results" }, d);
    expect(out.exitCode).toBe(1);
    const file = JSON.parse(written[out.outPath as string]);
    expect(file).toMatchObject({ spec: "SPEC-025", script: "score-rank", from: path.basename(RUN), rankTimeoutS: 180, verdict: "FAIL", reasons: ["speed"], medianMs50: 118_000, copyCheck: true });
    expect(file.thresholds).toEqual({ ndcgMargin: 0.05, speedMedianMs: 15_000, ratedTop: 10 });
    expect(file.difference).toBeCloseTo(0.1, 10); // Q01: 1 vs 0; nine ties: mean difference 0.1
    expect(file.inputs.runSha256).toMatch(/^[0-9a-f]{64}$/);
    expect(file.inputs.ratingsSha256).toMatch(/^[0-9a-f]{64}$/);
    expect(out.lines.join("\n")).toMatch(/FAIL/);
  });

  it("all rated, fast and better: PASS (exit 0)", async () => {
    const run = runFile(12_000);
    const medTop = new Set(run.runs[0].medcptOrder.slice(0, 10));
    const ratings = [
      ...[...new Set([...run.runs[0].pubmedTop.slice(0, 10), ...medTop])].map((pmid) => ({ questionId: "Q01", pmid, rating: medTop.has(pmid) ? 2 : 0 })),
      ...run.runs.slice(1).map((r) => ({ questionId: r.questionId, pmid: r.pubmedTop[0], rating: 1 })),
    ];
    const { d } = deps({ [RUN]: JSON.stringify(run), [RATINGS]: JSON.stringify(ratings) });
    const out = await runScoreRank({ from: RUN, ratingsPath: RATINGS, outDir: "/repo/eval/results" }, d);
    expect(out.exitCode).toBe(0);
  });

  it("a ratings file that isn't valid JSON is invalid input (exit 3) and writes nothing", async () => {
    const { d, written } = deps({ [RUN]: JSON.stringify(runFile()), [RATINGS]: "{not json" });
    const out = await runScoreRank({ from: RUN, ratingsPath: RATINGS, outDir: "/repo/eval/results" }, d);
    expect(out.exitCode).toBe(3);
    expect(Object.keys(written)).toEqual([]);
  });
});
