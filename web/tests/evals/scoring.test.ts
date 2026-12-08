// @vitest-environment jsdom
// M1 scoring (SPEC-001 §6): the scoring library and the two runners behind score:search and score:metrics.
// Everything here is synthetic: invented PMIDs, invented text, a fake PubMed client, an in-memory file system.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import {
  METRICS_THRESHOLD,
  SEARCH_THRESHOLD,
  ScoreInputError,
  buildMetricsResult,
  buildSearchResult,
  fingerprintQuestions,
  parseLabels,
  parseQuestions,
  parseRatings,
  parseSavedSearch,
  scoreMetrics,
  scoreSearch,
  valuesEqual,
  type FoundMetric,
  type Label,
  type Rating,
  type SearchRun,
} from "@/lib/scoring";
import { runMetricsScoring, runSearchScoring, type FsLike, type RunDeps } from "@/lib/scoring-run";
import { PubmedUnavailableError } from "@/lib/pubmed/client";
import type { PubmedRecord } from "@/lib/types";

const qid = (i: number) => `Q${String(i).padStart(2, "0")}`;
const pm = (q: number, k: number) => String(1000 * q + k); // PMID k (1 to 5) of question q

/** Ten ok runs, five papers each. */
function tenRuns(): SearchRun[] {
  return Array.from({ length: 10 }, (_, i) => ({
    questionId: qid(i + 1),
    status: "ok" as const,
    query: `query ${i + 1}`,
    pmids: [1, 2, 3, 4, 5, 6, 7].map((k) => pm(i + 1, k)),
  }));
}
/** Rate all top-5 papers of question numbers `qs`; the first of each rated `rating`, the rest 0. */
function rate(qs: number[], rating: 0 | 1 | 2 = 1): Rating[] {
  return qs.flatMap((q) =>
    [1, 2, 3, 4, 5].map((k) => ({ questionId: qid(q), pmid: pm(q, k), rating: (k === 3 ? rating : 0) as 0 | 1 | 2 })),
  );
}
const range = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i);

describe("thresholds are SPEC-001 §6", () => {
  it("search: 10 questions, 8 hits, top 5", () => {
    expect(SEARCH_THRESHOLD).toEqual({ questions: 10, hits: 8, top: 5 });
  });
  it("metrics: 30 abstracts, precision 0.95, recall 0.70", () => {
    expect(METRICS_THRESHOLD).toEqual({ abstracts: 30, precision: [19, 20], recall: [7, 10] });
  });
});

describe("scoreSearch", () => {
  it("passes when all 10 return and 8 have a relevant paper in the top 5", () => {
    const s = scoreSearch(tenRuns(), [...rate(range(1, 8), 1), ...rate([9, 10], 0)]);
    expect(s).toMatchObject({ total: 10, returned: 10, failed: 0, hitAt5: 8, complete: true, pass: true });
    expect(s.unrated).toEqual([]);
  });

  it("fails with 7 hits", () => {
    const s = scoreSearch(tenRuns(), [...rate(range(1, 7), 2), ...rate([8, 9, 10], 0)]);
    expect(s.hitAt5).toBe(7);
    expect(s.complete).toBe(true);
    expect(s.pass).toBe(false);
  });

  it("counts rating 1 and 2 as relevant and 0 as not", () => {
    const s = scoreSearch(tenRuns().slice(0, 2), [...rate([1], 1), ...rate([2], 0)]);
    expect(s.hitAt5).toBe(1);
  });

  it("only looks at the top 5: a relevant 6th paper is not a hit", () => {
    const runs = tenRuns();
    const ratings = [...rate(range(1, 10), 0), { questionId: "Q01", pmid: pm(1, 6), rating: 2 as const }];
    expect(scoreSearch(runs, ratings).hitAt5).toBe(0);
  });

  it("an unrated top-5 paper makes the result incomplete and not a pass, even with 10 hits", () => {
    const ratings = rate(range(1, 10), 1).filter((r) => !(r.questionId === "Q04" && r.pmid === pm(4, 2)));
    const s = scoreSearch(tenRuns(), ratings);
    expect(s.hitAt5).toBe(10);
    expect(s.unrated).toEqual([{ questionId: "Q04", pmid: pm(4, 2) }]);
    expect(s.complete).toBe(false);
    expect(s.pass).toBe(false);
  });

  it("lists every unrated top-5 paper when nothing is rated", () => {
    const s = scoreSearch(tenRuns(), []);
    expect(s.unrated).toHaveLength(50);
    expect(s.hitAt5).toBe(0);
    expect(s.pass).toBe(false);
  });

  it("a rating for a paper in another question does not count", () => {
    const s = scoreSearch(tenRuns().slice(0, 1), [{ questionId: "Q02", pmid: pm(1, 1), rating: 2 }]);
    expect(s.unrated).toHaveLength(5);
    expect(s.hitAt5).toBe(0);
  });

  it("a failed search (error or stopped) is a failure, not a skipped question", () => {
    const runs = tenRuns();
    runs[2] = { questionId: "Q03", status: "error", query: "", pmids: [] };
    runs[5] = { questionId: "Q06", status: "stopped", query: "", pmids: [] };
    const s = scoreSearch(runs, rate(range(1, 10), 1));
    expect(s).toMatchObject({ total: 10, returned: 8, failed: 2, hitAt5: 8, complete: true, pass: false });
  });

  it("a search that found nothing is not returned and is not a pass", () => {
    const runs = tenRuns();
    runs[0] = { questionId: "Q01", status: "ok", query: "q", pmids: [] };
    const s = scoreSearch(runs, rate(range(1, 10), 1));
    expect(s.returned).toBe(9);
    expect(s.pass).toBe(false);
  });

  it("fewer than 10 questions is not a pass", () => {
    const s = scoreSearch(tenRuns().slice(0, 9), rate(range(1, 9), 1));
    expect(s.hitAt5).toBe(9);
    expect(s.pass).toBe(false);
    expect(s.reasons.join(" ")).toMatch(/10/);
  });

  it("11 questions with 8 hits is not a pass: the threshold is for exactly 10", () => {
    const runs = [...tenRuns(), { questionId: "Q11", status: "ok" as const, query: "q", pmids: [pm(11, 1)] }];
    const s = scoreSearch(runs, [...rate(range(1, 8), 1), ...rate([9, 10], 0), ...rate([11], 0)]);
    expect(s).toMatchObject({ total: 11, hitAt5: 8, unrated: [] });
    expect(s.pass).toBe(false);
    expect(s.reasons.join(" ")).toMatch(/exactly 10/);
  });

  it("rejects the same question twice, and contradicting ratings", () => {
    const runs = tenRuns();
    expect(() => scoreSearch([...runs, runs[0]], [])).toThrow(ScoreInputError);
    expect(() =>
      scoreSearch(runs, [
        { questionId: "Q01", pmid: pm(1, 1), rating: 0 },
        { questionId: "Q01", pmid: pm(1, 1), rating: 2 },
      ]),
    ).toThrow(ScoreInputError);
  });

  it("the same rating written twice is accepted", () => {
    const r = { questionId: "Q01", pmid: pm(1, 1), rating: 1 as const };
    expect(() => scoreSearch(tenRuns(), [r, r])).not.toThrow();
  });
});

const L = (pmid: string, ...metrics: [string, number, string | null][]): Label => ({
  pmid,
  metrics: metrics.map(([kind, value, unit]) => ({ kind, value, unit })),
});
const F = (pmid: string, kind: string, value: number, unit: string | null = null): FoundMetric => ({ pmid, kind, value, unit });
/** `n` labelled papers, the first of which carries `first`; all others have no metrics. */
function labelsOf(n: number, first: Label): Label[] {
  return [first, ...Array.from({ length: n - 1 }, (_, i) => L(String(5000 + i)))];
}

describe("valuesEqual", () => {
  it("is equal for the same number, also when written 0.70 and 0.7", () => {
    expect(valuesEqual(0.705, 0.705)).toBe(true);
    expect(valuesEqual(0.7, Number("0.70"))).toBe(true);
    expect(valuesEqual(1200, 1200)).toBe(true);
  });
  it("tolerates only float noise, not a different digit", () => {
    expect(valuesEqual(0.1 + 0.2, 0.3)).toBe(true);
    expect(valuesEqual(0.81, 0.82)).toBe(false);
    expect(valuesEqual(0.705, 0.71)).toBe(false);
    expect(valuesEqual(1200, 1201)).toBe(false);
    expect(valuesEqual(NaN, NaN)).toBe(false);
  });
});

describe("scoreMetrics", () => {
  const first = L("1", ["auc", 0.81, null], ["n", 1200, null]);

  it("exact matches give precision 1 and recall 1", () => {
    const s = scoreMetrics([F("1", "auc", 0.81), F("1", "n", 1200)], labelsOf(30, first));
    expect(s).toMatchObject({ correct: 2, found: 2, labelled: 2, papers: 30, precision: 1, recall: 1, complete: true, pass: true });
  });

  it("a wrong value is shown but not correct", () => {
    const s = scoreMetrics([F("1", "auc", 0.82), F("1", "n", 1200)], labelsOf(30, first));
    expect(s).toMatchObject({ correct: 1, found: 2, labelled: 2, precision: 0.5, recall: 0.5, pass: false });
    expect(s.wrongShown).toEqual([F("1", "auc", 0.82)]);
    expect(s.missed).toEqual([L("1", ["auc", 0.81, null])]);
  });

  it("a wrong unit does not match", () => {
    const labels = labelsOf(30, L("1", ["follow_up", 5, "years"]));
    const s = scoreMetrics([F("1", "follow_up", 5, "months")], labels);
    expect(s).toMatchObject({ correct: 0, found: 1, labelled: 1, precision: 0, recall: 0, pass: false });
  });

  it("a wrong kind does not match", () => {
    const s = scoreMetrics([F("1", "hr", 1.5)], labelsOf(30, L("1", ["or", 1.5, null])));
    expect(s.correct).toBe(0);
  });

  it("the same value on another paper does not match", () => {
    const s = scoreMetrics([F("2", "n", 300)], [...labelsOf(29, L("1", ["n", 300, null])), L("2")]);
    expect(s.correct).toBe(0);
    expect(s.wrongShown).toEqual([F("2", "n", 300)]);
  });

  it("each label can match once: a value shown twice is one correct and one not", () => {
    const labels = labelsOf(30, L("1", ["n", 300, null]));
    const s = scoreMetrics([F("1", "n", 300), F("1", "n", 300)], labels);
    expect(s).toMatchObject({ correct: 1, found: 2, labelled: 1, precision: 0.5, recall: 1 });
  });

  it("two labels with the same value are both matched by two shown values", () => {
    const labels = labelsOf(30, L("1", ["n", 300, null], ["n", 300, null]));
    const s = scoreMetrics([F("1", "n", 300), F("1", "n", 300)], labels);
    expect(s).toMatchObject({ correct: 2, found: 2, labelled: 2 });
  });

  it("a paper with no metrics: anything shown for it is wrong", () => {
    const s = scoreMetrics([F("5000", "n", 10)], labelsOf(30, first));
    expect(s).toMatchObject({ correct: 0, found: 1, labelled: 2, precision: 0, recall: 0 });
  });

  it("if nothing was found precision is null, and it is not a pass", () => {
    const s = scoreMetrics([], labelsOf(30, first));
    expect(s.precision).toBeNull();
    expect(s.recall).toBe(0);
    expect(s.pass).toBe(false);
  });

  it("if nothing is labelled recall is null, and it is not a pass", () => {
    const s = scoreMetrics([], labelsOf(30, L("1")));
    expect(s.recall).toBeNull();
    expect(s.pass).toBe(false);
  });

  it("fewer than 30 labelled abstracts is incomplete and not a pass, even with a perfect score", () => {
    const s = scoreMetrics([F("1", "auc", 0.81), F("1", "n", 1200)], labelsOf(29, first));
    expect(s.precision).toBe(1);
    expect(s.complete).toBe(false);
    expect(s.pass).toBe(false);
    expect(s.reasons.join(" ")).toMatch(/30/);
  });

  it("ignores values for papers that are not labelled, and counts them", () => {
    const s = scoreMetrics([F("1", "auc", 0.81), F("1", "n", 1200), F("999", "n", 5)], labelsOf(30, first));
    expect(s).toMatchObject({ found: 2, ignored: 1, precision: 1 });
  });

  it("precision 0.95 passes and 0.94 fails; recall 0.70 passes and 0.69 fails", () => {
    // 20 shown, 19 correct = 0.95; labelled 27, 19 matched = 0.7037
    const labels: Label[] = [
      L("1", ...range(1, 27).map((i): [string, number, string | null] => ["n", 100 + i, null])),
      ...Array.from({ length: 29 }, (_, i) => L(String(7000 + i))),
    ];
    const good = range(1, 19).map((i) => F("1", "n", 100 + i));
    const at95 = scoreMetrics([...good, F("1", "n", 9999)], labels);
    expect(at95).toMatchObject({ correct: 19, found: 20, precision: 0.95 });
    expect(at95.pass).toBe(true);
    const below = scoreMetrics([...good, F("1", "n", 9999), F("1", "n", 9998), F("1", "n", 9997), F("1", "n", 9996)], labels);
    expect(below.precision).toBeCloseTo(19 / 23);
    expect(below.pass).toBe(false);
    // recall: 19 of 28 = 0.678
    const labels28: Label[] = [
      L("1", ...range(1, 28).map((i): [string, number, string | null] => ["n", 100 + i, null])),
      ...Array.from({ length: 29 }, (_, i) => L(String(7000 + i))),
    ];
    const r = scoreMetrics(good, labels28);
    expect(r.recall).toBeCloseTo(19 / 28);
    expect(r.pass).toBe(false);
    // 20 of 28 is 0.714: passes
    const r20 = scoreMetrics(range(1, 20).map((i) => F("1", "n", 100 + i)), labels28);
    expect(r20.pass).toBe(true);
  });

  it("recall exactly 0.70 passes (7 of 10)", () => {
    const labels = [
      L("1", ...range(1, 10).map((i): [string, number, string | null] => ["n", 10 + i, null])),
      ...Array.from({ length: 29 }, (_, i) => L(String(7000 + i))),
    ];
    const s = scoreMetrics(range(1, 7).map((i) => F("1", "n", 10 + i)), labels);
    expect(s).toMatchObject({ recall: 0.7, precision: 1, pass: true });
  });

  it("rejects the same PMID labelled twice", () => {
    expect(() => scoreMetrics([], [L("1"), L("1")])).toThrow(ScoreInputError);
  });
});

const tenQuestions = () => range(1, 10).map((i) => ({ id: qid(i), question: `Question ${i} text` }));

describe("parsers for Max's files", () => {
  it("parseQuestions accepts { id, question } and refuses a blank question or a repeated id", () => {
    const ten = tenQuestions();
    expect(parseQuestions(ten)).toEqual(ten);
    expect(() => parseQuestions([{ ...ten[0], question: "  " }, ...ten.slice(1)])).toThrow(/Q01/);
    expect(() => parseQuestions([...ten.slice(0, 9), { ...ten[9], id: "Q01" }])).toThrow(ScoreInputError);
    expect(() => parseQuestions(ten.slice(0, 9))).toThrow(/exactly 10/);
    expect(() => parseQuestions([...ten, { id: "Q11", question: "an eleventh" }])).toThrow(/exactly 10/);
    expect(() => parseQuestions({})).toThrow(ScoreInputError);
  });

  it("parseRatings accepts 0, 1, 2 and refuses anything else", () => {
    expect(parseRatings([{ questionId: "Q01", pmid: "123", rating: 2 }])).toHaveLength(1);
    expect(parseRatings([])).toEqual([]);
    expect(() => parseRatings([{ questionId: "Q01", pmid: "123", rating: 3 }])).toThrow(ScoreInputError);
    expect(() => parseRatings([{ questionId: "Q01", pmid: "abc", rating: 1 }])).toThrow(ScoreInputError);
  });

  it("parseLabels checks pmid, kind, value and unit", () => {
    expect(parseLabels([{ pmid: "9", metrics: [{ kind: "auc", value: 0.8, unit: null }] }])).toHaveLength(1);
    expect(() => parseLabels([{ pmid: "", metrics: [] }])).toThrow(/PMID/);
    expect(() => parseLabels([{ pmid: "9", metrics: [{ kind: "sd", value: 1, unit: null }] }])).toThrow(/kind/);
    expect(() => parseLabels([{ pmid: "9", metrics: [{ kind: "n", value: "12", unit: null }] }])).toThrow(/value/);
    expect(() => parseLabels([{ pmid: "9", metrics: [{ kind: "n", value: 12, unit: "weeks" }] }])).toThrow(/unit/);
    expect(() => parseLabels([{ pmid: "9", metrics: [] }, { pmid: "9", metrics: [] }])).toThrow(/twice|once/);
  });

  it("fingerprintQuestions is a hash of ids and texts: same set same print, any change a new one, no text inside", () => {
    const a = fingerprintQuestions(tenQuestions());
    expect(a.ids).toEqual(range(1, 10).map(qid));
    expect(a.fingerprint).toMatch(/^[0-9a-f]{64}$/);
    expect(fingerprintQuestions([...tenQuestions()].reverse())).toEqual(a);
    const changed = tenQuestions();
    changed[3].question = "Question 4 text, reworded";
    expect(fingerprintQuestions(changed).fingerprint).not.toBe(a.fingerprint);
    expect(JSON.stringify(a)).not.toContain("Question 4");
  });

  it("parseSavedSearch accepts what buildSearchResult writes", () => {
    const runs = tenRuns();
    const questionSet = fingerprintQuestions(tenQuestions());
    const saved = JSON.parse(JSON.stringify(buildSearchResult({ date: "2026-12-02T10:00:00.000Z", source: null, questionSet, runs, score: scoreSearch(runs, []) })));
    expect(parseSavedSearch(saved)).toEqual({ runs, questionSet });
    expect(() => parseSavedSearch({ ...saved, runs: runs.slice(0, 9) })).toThrow(/exactly 10/);
    expect(() => parseSavedSearch({ ...saved, questionSet: undefined })).toThrow(/question set/);
    expect(() => parseSavedSearch({ script: "score-metrics", runs })).toThrow(ScoreInputError);
    expect(() => parseSavedSearch({ script: "score-search", runs: [{ questionId: "Q01" }] })).toThrow(ScoreInputError);
  });
});

describe("result files hold no article text", () => {
  const SECRET_TITLE = "A Secret Title About Invented Cardiology";
  const SECRET_ABSTRACT = "Invented abstract sentence that must never be saved.";

  it("buildSearchResult keeps only the date, query, PMIDs and scores", () => {
    const runs = tenRuns().map((r) => ({
      ...r,
      // An outcome object carries articles; the builder must not copy them.
      articles: [{ record: { title: SECRET_TITLE, abstract: [{ text: SECRET_ABSTRACT }] }, sentences: [{ text: SECRET_ABSTRACT }] }],
      title: SECRET_TITLE,
    }));
    const out = buildSearchResult({ date: "2026-12-02T10:00:00.000Z", source: null, questionSet: fingerprintQuestions(tenQuestions()), runs, score: scoreSearch(runs, rate([1], 1)) });
    const text = JSON.stringify(out);
    expect(text).not.toContain(SECRET_TITLE);
    expect(text).not.toContain(SECRET_ABSTRACT);
    expect(out).toMatchObject({ script: "score-search", date: "2026-12-02T10:00:00.000Z" });
    expect((out.runs as SearchRun[])[0]).toEqual({ questionId: "Q01", status: "ok", query: "query 1", pmids: runs[0].pmids });
    expect(Object.keys(out.runs as object[])).toHaveLength(10);
  });

  it("buildMetricsResult keeps only PMIDs, kinds, values, units and scores", () => {
    const found = [
      { pmid: "1", kind: "auc", value: 0.81, unit: null, raw: SECRET_ABSTRACT, sentenceId: "1:2", interval: [0.7, 0.9], title: SECRET_TITLE },
    ] as unknown as FoundMetric[];
    const score = scoreMetrics(found, labelsOf(30, L("1", ["auc", 0.81, null])));
    const out = buildMetricsResult({ date: "2026-12-02T10:00:00.000Z", found, score, missingPmids: [] });
    const text = JSON.stringify(out);
    expect(text).not.toContain(SECRET_TITLE);
    expect(text).not.toContain(SECRET_ABSTRACT);
    expect(text).not.toContain("1:2");
    expect(out).toMatchObject({ script: "score-metrics", date: "2026-12-02T10:00:00.000Z" });
    expect(out.found).toEqual([{ pmid: "1", kind: "auc", value: 0.81, unit: null }]);
  });
});

// ---------------------------------------------------------------- runners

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

function record(pmid: string, abstract: string): PubmedRecord {
  return {
    pmid,
    title: `Title of invented paper ${pmid}`,
    abstract: [{ label: null, text: abstract }],
    mesh: [],
    keywords: [],
    articleTypes: [],
    journal: "Journal of Invented Things",
    year: 2020,
    retracted: false,
    titleSource: "article",
  };
}
function fakeClient(opts: { fail?: Set<string>; records?: Map<string, PubmedRecord>; calls?: { n: number } } = {}) {
  const calls = opts.calls ?? { n: 0 };
  return {
    calls,
    search: async (queries: string[]) => {
      calls.n++;
      const q = queries[0];
      if (opts.fail?.has(q)) throw new PubmedUnavailableError("down");
      // The question number is in the query text as a topic word, e.g. "topic07".
      const num = Number(/topic(\d+)/.exec(q)?.[1] ?? 0);
      return { query: q, translation: "", count: 7, pmids: [1, 2, 3, 4, 5, 6, 7].map((k) => pm(num, k)), tried: [{ query: q, count: 7 }] };
    },
    fetchRecords: async (pmids: string[]) => {
      calls.n++;
      return pmids.flatMap((p) => {
        const r = opts.records?.get(p) ?? record(p, "Invented abstract sentence that must never be saved.");
        return [r];
      });
    },
  };
}
const questionsJson = (n = 10) =>
  JSON.stringify(range(1, n).map((i) => ({ id: qid(i), question: `Heart failure readmission topic${String(i).padStart(2, "0")} prediction` })));
const ratingsJson = (qs: number[], rating: 0 | 1 | 2 = 1) => JSON.stringify(rate(qs, rating));

function deps(fs: FsLike, client: ReturnType<typeof fakeClient>): RunDeps {
  return { fs, client, now: () => NOW };
}

describe("runSearchScoring", () => {
  const opts = { questionsPath: "/q.json", relevancePath: "/r.json", outDir: OUT };

  it("first run: searches, saves the PMIDs, lists unrated top-5 papers, exits 2", async () => {
    const fs = new MemFs();
    fs.files.set("/q.json", questionsJson());
    const client = fakeClient();
    const out = await runSearchScoring(opts, deps(fs, client));
    expect(out.exitCode).toBe(2);
    expect(out.outPath).toBe("/out/score-search-2026-12-02T15-30-45Z.json");
    const saved = JSON.parse(fs.files.get(out.outPath!)!);
    expect(saved.script).toBe("score-search");
    expect(saved.date).toBe(NOW.toISOString());
    expect(saved.runs).toHaveLength(10);
    expect(saved.runs[0].pmids.slice(0, 2)).toEqual([pm(1, 1), pm(1, 2)]);
    const text = out.lines.join("\n");
    expect(text).toContain(`Q01 ${pm(1, 1)}`);
    expect(text).toContain(`--from ${out.outPath}`);
    expect(text).toContain(`Q10 ${pm(10, 5)}`);
    expect(text).not.toContain(pm(1, 6));
    expect(text).toMatch(/threshold/i);
    expect(fs.files.get(out.outPath!)).not.toContain("Title of invented");
    expect(fs.files.get(out.outPath!)).not.toContain("never be saved");
  });

  it("re-scores the same saved PMIDs with --from, without any search", async () => {
    const fs = new MemFs();
    fs.files.set("/q.json", questionsJson());
    const first = await runSearchScoring(opts, deps(fs, fakeClient()));
    fs.files.set("/r.json", ratingsJson(range(1, 10)));
    const calls = { n: 0 };
    const out = await runSearchScoring({ ...opts, from: first.outPath! }, deps(fs, fakeClient({ calls })));
    expect(calls.n).toBe(0);
    expect(out.exitCode).toBe(0);
    expect(out.outPath).not.toBe(first.outPath);
    const saved = JSON.parse(fs.files.get(out.outPath!)!);
    expect(saved.source).toBe("score-search-2026-12-02T15-30-45Z.json");
    expect(saved.score).toMatchObject({ hitAt5: 10, pass: true });
    expect(saved.runs).toEqual(JSON.parse(fs.files.get(first.outPath!)!).runs);
  });

  it("--from: 7 hits exits 1 and says which threshold was missed", async () => {
    const fs = new MemFs();
    fs.files.set("/q.json", questionsJson());
    const first = await runSearchScoring(opts, deps(fs, fakeClient()));
    fs.files.set("/r.json", JSON.stringify([...rate(range(1, 7), 1), ...rate([8, 9, 10], 0)]));
    const out = await runSearchScoring({ ...opts, from: first.outPath! }, deps(fs, fakeClient()));
    expect(out.exitCode).toBe(1);
    expect(out.lines.join("\n")).toMatch(/7/);
    expect(out.lines.join("\n")).toMatch(/at least 8/i);
  });

  it("--from with one paper still unrated exits 2 and names it", async () => {
    const fs = new MemFs();
    fs.files.set("/q.json", questionsJson());
    const first = await runSearchScoring(opts, deps(fs, fakeClient()));
    fs.files.set("/r.json", JSON.stringify(rate(range(1, 10), 1).filter((r) => r.pmid !== pm(10, 5))));
    const out = await runSearchScoring({ ...opts, from: first.outPath! }, deps(fs, fakeClient()));
    expect(out.exitCode).toBe(2);
    expect(out.lines.join("\n")).toContain(`Q10 ${pm(10, 5)}`);
    // The hint points at the first run's PMIDs, not at this re-score's own file.
    expect(out.lines.join("\n")).toContain(`--from ${first.outPath}`);
  });

  it("a search that fails counts as a failure, and the run still finishes", async () => {
    const fs = new MemFs();
    fs.files.set("/q.json", questionsJson());
    fs.files.set("/r.json", ratingsJson(range(1, 10)));
    const client = fakeClient();
    const failing = { ...client, search: async (qs: string[]) => (/topic03/.test(qs[0]) ? Promise.reject(new PubmedUnavailableError("down")) : client.search(qs)) };
    const out = await runSearchScoring(opts, deps(fs, failing as ReturnType<typeof fakeClient>));
    const saved = JSON.parse(fs.files.get(out.outPath!)!);
    expect(saved.runs[2]).toMatchObject({ questionId: "Q03", status: "error", pmids: [] });
    expect(saved.score).toMatchObject({ returned: 9, failed: 1, pass: false });
    expect(out.exitCode).toBe(1);
  });

  it("a search that comes back as a PubMed failure still counts as a failed search (saved, exit 1)", async () => {
    const fs = new MemFs();
    fs.files.set("/q.json", questionsJson());
    const client = { ...fakeClient(), search: async () => Promise.reject(new PubmedUnavailableError("down")) };
    const out = await runSearchScoring(opts, deps(fs, client as ReturnType<typeof fakeClient>));
    expect(fs.written(OUT).length).toBe(1);
    const saved = JSON.parse(fs.files.get(out.outPath!)!);
    expect(saved.runs.every((r: { status: string }) => r.status === "error")).toBe(true);
    expect(saved.score.failed).toBe(10);
    expect(out.exitCode).toBe(1); // a failed search is a failure, not a crash
  });

  it("a code bug (plain Error) is not scored as a failed search: it rethrows and saves nothing", async () => {
    const fs = new MemFs();
    fs.files.set("/q.json", questionsJson());
    const client = { ...fakeClient(), search: async () => Promise.reject(new Error("bug in our code")) };
    await expect(runSearchScoring(opts, deps(fs, client as ReturnType<typeof fakeClient>))).rejects.toThrow("bug in our code");
    expect(fs.written(OUT)).toEqual([]);
  });

  it("refuses a blank question before any search (exit 3)", async () => {
    const fs = new MemFs();
    fs.files.set("/q.json", JSON.stringify([{ id: "Q01", question: "" }]));
    const calls = { n: 0 };
    const out = await runSearchScoring(opts, deps(fs, fakeClient({ calls })));
    expect(out.exitCode).toBe(3);
    expect(calls.n).toBe(0);
    expect(fs.written(OUT)).toEqual([]);
  });

  it.each([9, 11])("%i questions is invalid input (exit 3): the set is exactly 10, and nothing is searched", async (n) => {
    const fs = new MemFs();
    fs.files.set("/q.json", questionsJson(n));
    fs.files.set("/r.json", ratingsJson(range(1, n)));
    const calls = { n: 0 };
    const out = await runSearchScoring(opts, deps(fs, fakeClient({ calls })));
    expect(out.exitCode).toBe(3);
    expect(out.lines.join("\n")).toMatch(/exactly 10/);
    expect(calls.n).toBe(0);
    expect(fs.written(OUT)).toEqual([]);
  });

  it("--from refuses a saved run whose question set changed: same ids, new text (exit 3)", async () => {
    const fs = new MemFs();
    fs.files.set("/q.json", questionsJson());
    const first = await runSearchScoring(opts, deps(fs, fakeClient()));
    fs.files.set("/r.json", ratingsJson(range(1, 10)));
    fs.files.set("/q.json", questionsJson().replace("topic04", "topic44"));
    const out = await runSearchScoring({ ...opts, from: first.outPath! }, deps(fs, fakeClient()));
    expect(out.exitCode).toBe(3);
    expect(out.lines.join("\n")).toMatch(/different question set/);
    expect(fs.written(OUT)).toEqual([first.outPath]);
  });

  it("--from refuses a questions file with other ids (exit 3), and a missing one", async () => {
    const fs = new MemFs();
    fs.files.set("/q.json", questionsJson());
    const first = await runSearchScoring(opts, deps(fs, fakeClient()));
    fs.files.set("/q.json", questionsJson().replace('"Q10"', '"Q99"'));
    expect((await runSearchScoring({ ...opts, from: first.outPath! }, deps(fs, fakeClient()))).exitCode).toBe(3);
    fs.files.delete("/q.json");
    expect((await runSearchScoring({ ...opts, from: first.outPath! }, deps(fs, fakeClient()))).exitCode).toBe(3);
  });

  it("the saved file holds a fingerprint of the question set, not the question text", async () => {
    const fs = new MemFs();
    fs.files.set("/q.json", questionsJson());
    const out = await runSearchScoring(opts, deps(fs, fakeClient()));
    const text = fs.files.get(out.outPath!)!;
    expect(JSON.parse(text).questionSet.fingerprint).toMatch(/^[0-9a-f]{64}$/);
    expect(text).not.toContain("Heart failure readmission");
  });

  it("--from saves only the file name as source, never the folder path", async () => {
    const fs = new MemFs();
    fs.files.set("/q.json", questionsJson());
    const first = await runSearchScoring(opts, deps(fs, fakeClient()));
    const abs = "/Users/someone/work/results/score-search-saved.json";
    fs.files.set(abs, fs.files.get(first.outPath!)!);
    const out = await runSearchScoring({ ...opts, from: abs }, deps(fs, fakeClient()));
    const text = fs.files.get(out.outPath!)!;
    expect(JSON.parse(text).source).toBe("score-search-saved.json");
    expect(text).not.toContain("/Users/someone");
  });

  it("a missing questions file is an input error (exit 3)", async () => {
    const out = await runSearchScoring(opts, deps(new MemFs(), fakeClient()));
    expect(out.exitCode).toBe(3);
  });
});

describe("runMetricsScoring", () => {
  const opts = { labelsPath: "/l.json", outDir: OUT };
  const pmidOf = (i: number) => String(7000 + i);
  const abstractOf = (i: number) => `The AUC was 0.8${i % 10}. A total of ${1000 + i} patients were included.`;
  const goodRecords = () => new Map(range(1, 30).map((i) => [pmidOf(i), record(pmidOf(i), abstractOf(i))] as const));
  const goodLabels = () =>
    range(1, 30).map((i) => ({
      pmid: pmidOf(i),
      metrics: [
        { kind: "auc", value: Number(`0.8${i % 10}`), unit: null },
        { kind: "n", value: 1000 + i, unit: null },
      ],
    }));

  it("passes when the app finds the labelled values, and saves PMIDs, values and scores only", async () => {
    const fs = new MemFs();
    fs.files.set("/l.json", JSON.stringify(goodLabels()));
    const out = await runMetricsScoring(opts, deps(fs, fakeClient({ records: goodRecords() })));
    expect(out.exitCode).toBe(0);
    const text = fs.files.get(out.outPath!)!;
    const saved = JSON.parse(text);
    expect(saved.script).toBe("score-metrics");
    expect(saved.score).toMatchObject({ precision: 1, recall: 1, correct: 60, found: 60, labelled: 60, papers: 30, pass: true });
    expect(text).not.toContain("Title of invented");
    expect(text).not.toContain("patients were included");
    expect(out.lines.join("\n")).toMatch(/precision/i);
    expect(out.lines.join("\n")).toMatch(/0\.95/);
  });

  it("exits 1 when a value is wrong, and lists the wrong value (not the sentence)", async () => {
    const fs = new MemFs();
    const records = goodRecords();
    records.set(pmidOf(1), record(pmidOf(1), "The AUC was 0.99. A total of 1001 patients were included."));
    fs.files.set("/l.json", JSON.stringify(goodLabels()));
    const out = await runMetricsScoring(opts, deps(fs, fakeClient({ records })));
    expect(out.exitCode).toBe(0); // 59 of 60 correct = 0.983, recall 0.983: still a pass
    const saved = JSON.parse(fs.files.get(out.outPath!)!);
    expect(saved.score.wrongShown).toEqual([{ pmid: pmidOf(1), kind: "auc", value: 0.99, unit: null }]);
    // Three more wrong papers push precision below 0.95.
    for (const i of [2, 3, 4]) records.set(pmidOf(i), record(pmidOf(i), `The AUC was 0.99. A total of ${1000 + i} patients were included.`));
    const out2 = await runMetricsScoring(opts, deps(fs, fakeClient({ records })));
    expect(out2.exitCode).toBe(1);
  });

  it("a labelled PMID that PubMed does not return makes the run incomplete (exit 2)", async () => {
    const fs = new MemFs();
    const records = goodRecords();
    records.delete(pmidOf(30));
    fs.files.set("/l.json", JSON.stringify(goodLabels()));
    const client = fakeClient({ records });
    const out = await runMetricsScoring(opts, deps(fs, { ...client, fetchRecords: async (ids: string[]) => ids.flatMap((p) => (records.has(p) ? [records.get(p)!] : [])) }));
    expect(out.exitCode).toBe(2);
    expect(out.lines.join("\n")).toContain(pmidOf(30));
    expect(JSON.parse(fs.files.get(out.outPath!)!).missingPmids).toEqual([pmidOf(30)]);
  });

  it("fewer than 30 labelled abstracts is not a pass (exit 2)", async () => {
    const fs = new MemFs();
    fs.files.set("/l.json", JSON.stringify(goodLabels().slice(0, 29)));
    const out = await runMetricsScoring(opts, deps(fs, fakeClient({ records: goodRecords() })));
    expect(out.exitCode).toBe(2);
  });

  it("a blank PMID row (an unfilled template) is an input error (exit 3) before any fetch", async () => {
    const fs = new MemFs();
    fs.files.set("/l.json", JSON.stringify([...goodLabels().slice(0, 29), { pmid: "", metrics: [] }]));
    const calls = { n: 0 };
    const out = await runMetricsScoring(opts, deps(fs, fakeClient({ calls, records: goodRecords() })));
    expect(out.exitCode).toBe(3);
    expect(calls.n).toBe(0);
  });

  it("a PubMed failure is exit 3 and writes no result", async () => {
    const fs = new MemFs();
    fs.files.set("/l.json", JSON.stringify(goodLabels()));
    const client = { ...fakeClient(), fetchRecords: async () => Promise.reject(new PubmedUnavailableError("down")) };
    const out = await runMetricsScoring(opts, deps(fs, client as ReturnType<typeof fakeClient>));
    expect(out.exitCode).toBe(3);
    expect(fs.written(OUT)).toEqual([]);
  });

  it("--records-xml reads records from a local file and makes no client call", async () => {
    const fs = new MemFs();
    const xml = readFileSync(join(process.cwd(), "tests", "fixtures", "pubmed_efetch.xml"), "utf8");
    fs.files.set("/rec.xml", xml);
    fs.files.set("/l.json", JSON.stringify([{ pmid: "90000001", metrics: [] }]));
    const calls = { n: 0 };
    const out = await runMetricsScoring({ ...opts, recordsXmlPath: "/rec.xml" }, deps(fs, fakeClient({ calls })));
    expect(calls.n).toBe(0);
    expect(out.exitCode).toBe(2); // one labelled paper: incomplete
    expect(JSON.parse(fs.files.get(out.outPath!)!).score.papers).toBe(1);
  });
});
