// M3 Task 5 (SPEC-025 D8, A3; SPEC-001 §6 MedCPT row): the blind rating sheet and the MedCPT score. Synthetic run files
// and ratings only; nothing here opens the network or reads a real abstract.
import path from "node:path";
import { describe, expect, it } from "vitest";

import {
  NDCG_MARGIN,
  SPEED_MEDIAN_MS,
  buildSheet,
  mergeRatings,
  parseRankRun,
  parseRankRatings,
  rankVerdict,
  scoreRank,
  sheetOutDirProblem,
  type RankRun,
} from "@/lib/rank/rank-eval";
import { ScoreInputError } from "@/lib/scoring";

const ids = (prefix: string, n: number) => Array.from({ length: n }, (_, i) => `${prefix}${String(i).padStart(2, "0")}`);

/** A run where every question ranked 50 papers in `ms`; MedCPT's order is PubMed's reversed. */
function run(over: { ms?: number; copyPass?: boolean; questions?: number } = {}): RankRun {
  const n = over.questions ?? 2;
  return parseRankRun({
    spec: "SPEC-025",
    script: "medcpt-live",
    date: "2026-12-12T00:00:00.000Z",
    model: { repo: "<repo>", revision: "<commit>", dtype: "q8" },
    copyCheck: { pass: over.copyPass ?? true, queries: [] },
    origins: [],
    blocked: [],
    modelBytes: 1,
    rankTimeoutS: 180,
    runs: Array.from({ length: n }, (_, q) => {
      const pubmedTop = ids(`${q + 1}0`, 50);
      return { questionId: `Q0${q + 1}`, status: "ok", query: "q", searchedAt: "t", pubmedTop, medcptOrder: [...pubmedTop].reverse(), rankMs: over.ms ?? 10_000 };
    }),
  });
}

/** Ratings for every paper in either top 10: `good` papers (MedCPT's top 10 = PubMed's bottom) get `rel`, the rest 0. */
function ratingsFor(r: RankRun, rel: (questionIndex: number, pmid: string, inMedcptTop: boolean) => 0 | 1 | 2) {
  return r.runs.flatMap((x, q) => {
    const med = new Set(x.medcptOrder.slice(0, 10));
    const all = new Set([...x.pubmedTop.slice(0, 10), ...med]);
    return [...all].map((pmid) => ({ questionId: x.questionId, pmid, rating: rel(q, pmid, med.has(pmid)) }));
  });
}

describe("scoreRank verdicts (SPEC-001 §6 MedCPT row, SPEC-025 D8)", () => {
  it("PASS: nDCG@10 at least 0.05 above PubMed's, a 50-paper median of at most 15 s, and the copy check true", () => {
    const r = run({ ms: SPEED_MEDIAN_MS });
    const s = scoreRank(r, parseRankRatings(ratingsFor(r, (_q, _p, inMed) => (inMed ? 2 : 0))));
    expect(s.meanMedcpt - s.meanPubmed).toBeGreaterThanOrEqual(NDCG_MARGIN);
    expect(s.medianMs50).toBe(15_000);
    expect(s.verdict).toBe("PASS");
    expect(s.unrated).toEqual([]);
  });

  it("FAIL: a difference of 0.049 is below the margin; 0.05 is enough", () => {
    const ok = { complete: true, difference: 0.05, medianMs50: 15_000, copyPass: true };
    expect(rankVerdict(ok)).toEqual({ verdict: "PASS", reasons: [] });
    expect(rankVerdict({ ...ok, difference: 0.049 })).toEqual({ verdict: "FAIL", reasons: ["ndcg"] });
    expect(rankVerdict({ ...ok, difference: 0.15 - 0.1 })).toEqual({ verdict: "PASS", reasons: [] }); // float rounding
    expect(rankVerdict({ ...ok, medianMs50: 15_001 })).toEqual({ verdict: "FAIL", reasons: ["speed"] });
    expect(rankVerdict({ ...ok, medianMs50: null })).toEqual({ verdict: "INCOMPLETE", reasons: ["speed-not-measured"] });
  });

  it("equal ratings everywhere give both orders the same nDCG, so MedCPT fails the margin", () => {
    const r = run();
    const s = scoreRank(r, parseRankRatings(ratingsFor(r, () => 1)));
    expect(s.meanMedcpt).toBe(s.meanPubmed);
    expect(s.verdict).toBe("FAIL");
    expect(s.reasons).toEqual(["ndcg"]);
  });

  it("INCOMPLETE: one unrated top-10 paper", () => {
    const r = run();
    const all = ratingsFor(r, (_q, _p, inMed) => (inMed ? 2 : 0));
    const missing = all[3];
    const s = scoreRank(r, parseRankRatings(all.filter((x) => x !== missing)));
    expect(s.verdict).toBe("INCOMPLETE");
    expect(s.unrated).toEqual([{ questionId: missing.questionId, pmid: missing.pmid }]);
  });

  it("a rating left as null in the filled-in template counts as unrated", () => {
    const r = run();
    const all = ratingsFor(r, () => 1).map((x, i) => (i === 0 ? { ...x, rating: null } : x));
    const s = scoreRank(r, parseRankRatings(all));
    expect(s.verdict).toBe("INCOMPLETE");
    expect(s.unrated).toHaveLength(1);
  });

  it("a failed copy check gives FAIL even with a good nDCG", () => {
    const r = run({ copyPass: false });
    const s = scoreRank(r, parseRankRatings(ratingsFor(r, (_q, _p, inMed) => (inMed ? 2 : 0))));
    expect(s.verdict).toBe("FAIL");
    expect(s.reasons).toEqual(["copy-check"]);
  });

  it("a 50-paper median over 15 s gives FAIL even with a good nDCG (the measured MedCPT case)", () => {
    const r = run({ ms: 118_000 });
    const s = scoreRank(r, parseRankRatings(ratingsFor(r, (_q, _p, inMed) => (inMed ? 2 : 0))));
    expect(s.verdict).toBe("FAIL");
    expect(s.reasons).toEqual(["speed"]);
  });

  it("the speed median uses only questions that ranked 50 papers, and reports the all-question median too", () => {
    const r = run({ ms: 100_000, questions: 3 });
    r.runs[2] = { ...r.runs[2], pubmedTop: r.runs[2].pubmedTop.slice(0, 2), medcptOrder: r.runs[2].medcptOrder.slice(48), rankMs: 2_000 };
    const s = scoreRank(r, parseRankRatings(ratingsFor(r, () => 1)));
    expect(s.medianMs50).toBe(100_000);
    expect(s.medianMsAll).toBe(100_000);
    expect(s.papersPerQuestion).toEqual([50, 50, 2]);
  });

  it("SPEC-025 A3: a question that fell back counts as PubMed's order for MedCPT", () => {
    const r = run();
    r.runs[0] = { ...r.runs[0], status: "fallback", medcptOrder: [], rankMs: null };
    const s = scoreRank(r, parseRankRatings(ratingsFor(r, (_q, _p, inMed) => (inMed ? 2 : 0))));
    expect(s.perQuestion[0].ndcgMedcpt).toBe(s.perQuestion[0].ndcgPubmed);
    expect(s.perQuestion[0].fellBack).toBe(true);
  });

  it("a question whose search failed makes the result INCOMPLETE (D8 rates all 10 questions)", () => {
    const r = run();
    r.runs[1] = { ...r.runs[1], status: "search_failed", pubmedTop: [], medcptOrder: [], rankMs: null };
    const s = scoreRank(r, parseRankRatings(ratingsFor(r, () => 1)));
    expect(s.verdict).toBe("INCOMPLETE");
    expect(s.searchFailed).toEqual(["Q02"]);
  });
});

describe("rating and run file checks", () => {
  it("the same pair rated twice with different ratings is invalid input", () => {
    expect(() =>
      parseRankRatings([
        { questionId: "Q01", pmid: "1", rating: 0 },
        { questionId: "Q01", pmid: "1", rating: 2 },
      ]),
    ).toThrow(ScoreInputError);
  });

  it("a run file without runs is invalid input", () => {
    expect(() => parseRankRun({ spec: "SPEC-025", copyCheck: { pass: true } })).toThrow(ScoreInputError);
  });
});

describe("the blind sheet (SPEC-025 D8)", () => {
  it("lists the union of both top 10s per question, with no rank, order or score field", () => {
    const r = run();
    const sheet = buildSheet(r);
    const q1 = sheet.filter((row) => row.questionId === "Q01");
    expect(q1).toHaveLength(20); // reversed order: the two top 10s don't overlap
    for (const row of sheet) expect(Object.keys(row).sort()).toEqual(["pmid", "questionId"]);
  });

  it("is in the same shuffled order on every run, and not in either order's sequence", () => {
    const r = run();
    const a = buildSheet(r).map((x) => x.pmid);
    expect(buildSheet(r).map((x) => x.pmid)).toEqual(a);
    const q1 = a.slice(0, 20);
    expect(q1).not.toEqual([...r.runs[0].pubmedTop.slice(0, 10), ...r.runs[0].medcptOrder.slice(0, 10)]);
    expect(q1).not.toEqual([...q1].sort());
  });

  it("doesn't depend on which order listed a paper first (the union is sorted before the shuffle)", () => {
    const r = run();
    const swapped = { ...r, runs: r.runs.map((x) => ({ ...x, pubmedTop: x.medcptOrder, medcptOrder: x.pubmedTop })) };
    expect(buildSheet(swapped)).toEqual(buildSheet(r));
  });

  it("refuses to write the sheet inside the repository, because it shows abstract text", () => {
    const repo = path.resolve(__dirname, "..", "..", "..");
    expect(sheetOutDirProblem(path.join(repo, "eval"), repo)).toMatch(/inside the repository/);
    expect(sheetOutDirProblem(repo, repo)).toMatch(/inside the repository/);
    expect(sheetOutDirProblem("/private/tmp/claude-x/scratchpad", repo)).toBeNull();
  });
});

describe("rated pairs and merging (SPEC-027 D5)", () => {
  it("buildSheet leaves out pairs already rated, keeps every other pair, and is deterministic", () => {
    const r = run();
    const full = buildSheet(r);
    expect(buildSheet(r, [])).toEqual(full); // no rated pairs: today's sheet, unchanged
    const rated = full.filter((_, i) => i % 3 === 0).map((x) => ({ questionId: x.questionId, pmid: x.pmid }));
    const rest = buildSheet(r, rated);
    const key = (x: { questionId: string; pmid: string }) => `${x.questionId}|${x.pmid}`;
    const ratedKeys = new Set(rated.map(key));
    expect(rest).toEqual(full.filter((x) => !ratedKeys.has(key(x)))); // same relative order, nothing else lost
    expect(buildSheet(r, rated)).toEqual(rest);
  });

  it("mergeRatings appends new ratings", () => {
    const existing = [{ questionId: "Q90", pmid: "1", rating: 2 as const }];
    const added = [{ questionId: "Q90", pmid: "2", rating: 0 as const }];
    expect(mergeRatings(existing, added)).toEqual([...existing, ...added]);
    expect(existing).toHaveLength(1); // inputs are not changed
  });

  it("mergeRatings replaces a null entry in existing", () => {
    const existing = [
      { questionId: "Q90", pmid: "1", rating: null },
      { questionId: "Q90", pmid: "2", rating: 2 as const },
    ];
    const merged = mergeRatings(existing, [{ questionId: "Q90", pmid: "1", rating: 1 }]);
    expect(merged).toEqual([
      { questionId: "Q90", pmid: "1", rating: 1 },
      { questionId: "Q90", pmid: "2", rating: 2 },
    ]);
    expect(() => mergeRatings(existing, [{ questionId: "Q90", pmid: "2", rating: 0 }])).toThrow(ScoreInputError);
    expect(() => mergeRatings(existing, [{ questionId: "Q90", pmid: "1", rating: null }])).toThrow(ScoreInputError);
  });

  it("mergeRatings refuses a pair that is already rated", () => {
    const existing = [{ questionId: "Q90", pmid: "1", rating: 2 as const }];
    expect(() => mergeRatings(existing, [{ questionId: "Q90", pmid: "1", rating: 2 }])).toThrow(ScoreInputError);
  });

  it("mergeRatings refuses a pair repeated in the new ratings", () => {
    const added = [
      { questionId: "Q90", pmid: "2", rating: 0 as const },
      { questionId: "Q90", pmid: "2", rating: 1 as const },
    ];
    expect(() => mergeRatings([], added)).toThrow(ScoreInputError);
  });
});
