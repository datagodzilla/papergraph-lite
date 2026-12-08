import { describe, expect, it } from "vitest";

import { extractMetrics, type Metric } from "@/lib/evidence/metrics";
import type { EvidenceSentence } from "@/lib/evidence/sentences";
import { studyType } from "@/lib/evidence/study-type";
import type { PubmedRecord } from "@/lib/types";

function sent(text: string, n = 1, pmid = "111"): EvidenceSentence {
  return { id: `${pmid}:${n}`, pmid, section: null, text };
}

type Want = Partial<Pick<Metric, "kind" | "value" | "unit" | "interval">>;

/** One sentence per row. `unit` and `interval` default to null when omitted. */
const ROWS: { text: string; want: Want[] }[] = [
  { text: "AUC 0.705 (95% CI 0.69-0.72)", want: [{ kind: "auc", value: 0.705, interval: [0.69, 0.72] }] },
  { text: "C-statistic of 0·71", want: [{ kind: "auc", value: 0.71 }] },
  { text: "AUROC 0.78 vs 0.61 for LACE", want: [{ kind: "auc", value: 0.78 }, { kind: "auc", value: 0.61 }] },
  { text: "HR, 0.74; 95% CI, 0.65 to 0.85", want: [{ kind: "hr", value: 0.74, interval: [0.65, 0.85] }] },
  { text: "adjusted odds ratio 1.20 (1.05–1.37)", want: [{ kind: "or", value: 1.2, interval: [1.05, 1.37] }] },
  { text: "a total of 27,714 patients", want: [{ kind: "n", value: 27714 }] },
  { text: "(n = 412)", want: [{ kind: "n", value: 412 }] },
  { text: "median follow-up of 2.4 years", want: [{ kind: "follow_up", value: 2.4, unit: "years" }] },
  // Added rows: other names, separators and units
  { text: "The risk ratio was 1.30 (1.10—1.55).", want: [{ kind: "rr", value: 1.3, interval: [1.1, 1.55] }] },
  { text: "RR: 0.85", want: [{ kind: "rr", value: 0.85 }] },
  { text: "relative risk of 2.10", want: [{ kind: "rr", value: 2.1 }] },
  { text: "OR=1.45, 95% confidence interval 1.1-1.9", want: [{ kind: "or", value: 1.45, interval: [1.1, 1.9] }] },
  { text: "area under the receiver operating characteristic curve was 0.82", want: [{ kind: "auc", value: 0.82 }] },
  { text: "AUC 0.78 (0.70-0.80) versus 0.61", want: [{ kind: "auc", value: 0.78, interval: [0.7, 0.8] }, { kind: "auc", value: 0.61 }] },
  { text: "AUC 0.78 compared with 0.61", want: [{ kind: "auc", value: 0.78 }, { kind: "auc", value: 0.61 }] },
  { text: "follow-up was 18 months", want: [{ kind: "follow_up", value: 18, unit: "months" }] },
  { text: "follow-up of 30 days", want: [{ kind: "follow_up", value: 30, unit: "days" }] },
  { text: "n=1,204 and N = 80", want: [{ kind: "n", value: 1204 }, { kind: "n", value: 80 }] },
  { text: "AUC 0.74 and OR 1.5 (1.2-1.9) including 300 participants", want: [{ kind: "auc", value: 0.74 }, { kind: "or", value: 1.5, interval: [1.2, 1.9] }, { kind: "n", value: 300 }] },
  // A second AUC counts only after vs / versus / compared with, and only if valid
  { text: "AUROC 0.78 and 0.61", want: [{ kind: "auc", value: 0.78 }] },
  { text: "AUC 0.78 vs 0.45", want: [{ kind: "auc", value: 0.78 }] },
  // Sample size from a group word needs an enrolment cue
  { text: "412 patients were enrolled", want: [{ kind: "n", value: 412 }] },
  { text: "we enrolled 98 adults", want: [{ kind: "n", value: 98 }] },
  { text: "A cohort of 1,250 participants", want: [{ kind: "n", value: 1250 }] },
  { text: "250 subjects was randomised", want: [{ kind: "n", value: 250 }] },
  { text: "In 2019, we enrolled 2,019 patients", want: [{ kind: "n", value: 2019 }] },
  // Interval kept only when low <= high and the value lies between them
  { text: "HR 0.74 (0.85-0.65)", want: [{ kind: "hr", value: 0.74, interval: null }] },
  { text: "HR 0.74 (0.80-0.90)", want: [{ kind: "hr", value: 0.74, interval: null }] },
  { text: "OR 1.20 (95% CI 1.05-1.37", want: [{ kind: "or", value: 1.2 }] },
  // Normal text after the value is not a unit
  { text: "HR 0.74 (95% CI 0.65-0.85)", want: [{ kind: "hr", value: 0.74, interval: [0.65, 0.85] }] },
  { text: "OR 1.20 (1.05–1.37) for readmission", want: [{ kind: "or", value: 1.2, interval: [1.05, 1.37] }] },
  { text: "AUC 0.71 in the validation cohort", want: [{ kind: "auc", value: 0.71 }] },
];

const NOTHING: string[] = [
  "AUC did not differ (p = 0.80)",
  "AUC improved by 5%",
  "p = 0.80",
  "In 2018, AUC was reported",
  "AUC 1.7",
  "heart rate (HR) 72 bpm",
  "OR 12 operating room",
  // Added rules
  "In 2019 patients were enrolled",
  "3 to 412 patients were included",
  "enrolled 3-412 patients",
  "Sepsis developed in 12 patients",
  "Of these, 4 patients died.",
  "AUC 0.7",
  "AUC 0.45",
  "AUC 71%",
  "AUC 0,71",
  "HR 72.5 bpm",
  "or 1.5 times higher",
  "OR 0.00",
  "HR was 0 in controls",
  "The AUC of the model was 0.80",
  "minimum follow-up of 1 year",
  "follow-up of 2 to 3 years",
  "follow-up of 5 weeks",
  "n = 12.5",
  "2.4 patients",
  "12 adult patients",
  // A ratio or AUC followed by a unit is not that metric
  "OR 1.2 mg/day",
  "HR 0.9 seconds",
  "HR 2.1 times",
  "RR 18.5 breaths per minute",
  "AUC 0.85 mg·h/L",
  "AUC 0.80 ng·h/mL",
];

describe("extractMetrics table", () => {
  for (const row of ROWS) {
    it(`extracts from: ${row.text}`, () => {
      const s = sent(row.text);
      const got = extractMetrics([s]);
      expect(got).toHaveLength(row.want.length);
      row.want.forEach((w, i) => {
        const m = got[i];
        expect(m.kind).toBe(w.kind);
        expect(m.value).toBe(w.value);
        expect(m.unit).toBe(w.unit ?? null);
        expect(m.interval).toEqual(w.interval ?? null);
        expect(m.sentenceId).toBe(s.id);
        expect(m.raw.length).toBeGreaterThan(0);
        expect(s.text.includes(m.raw)).toBe(true);
      });
    });
  }
  for (const text of NOTHING) {
    it(`extracts nothing from: ${text}`, () => {
      expect(extractMetrics([sent(text)])).toEqual([]);
    });
  }
});

describe("sample size written twice in one sentence (DECISION-DEDUP-N)", () => {
  const ns = (...texts: string[]) => extractMetrics(texts.map((t, i) => sent(t, i + 1))).filter((m) => m.kind === "n");

  it("A total of 1,234 patients (n = 1234) were included. gives one n, the first in text order", () => {
    const got = ns("A total of 1,234 patients (n = 1234) were included.");
    expect(got.map((m) => m.value)).toEqual([1234]);
    expect(got[0].raw).toBe("1,234 patients");
  });
  it("412 patients were enrolled (n = 412) gives one n", () => {
    expect(ns("412 patients were enrolled (n = 412)").map((m) => m.value)).toEqual([412]);
  });
  it("n = 412 patients gives one n (overlapping spans)", () => {
    const got = ns("n = 412 patients");
    expect(got.map((m) => m.value)).toEqual([412]);
    expect(got[0].raw).toBe("n = 412");
  });
  it("two separate groups of equal size in one sentence give one n", () => {
    expect(ns("a total of 300 patients and 300 controls were enrolled").map((m) => m.value)).toEqual([300]);
  });
  it("different values in one sentence both stay", () => {
    expect(ns("n=1,204 and N = 80").map((m) => m.value)).toEqual([1204, 80]);
  });
  it("the same n in two different sentences stays twice", () => {
    expect(ns("(n = 412)", "412 patients were enrolled").map((m) => m.value)).toEqual([412, 412]);
  });
  it("other kinds are not de-duplicated", () => {
    const got = extractMetrics([sent("HR 1.5 and OR 1.5, AUC 0.80 and AUC 0.80 vs 0.80")]);
    expect(got.length).toBeGreaterThanOrEqual(4);
  });
});

describe("extractMetrics contract", () => {
  it("returns [] for an empty list", () => {
    expect(extractMetrics([])).toEqual([]);
  });

  it("keeps input order across sentences and tags each with its sentence", () => {
    const a = sent("OR 1.5 and AUC 0.80", 1);
    const b = sent("No numbers here", 2);
    const c = sent("median follow-up of 3 years", 3);
    const got = extractMetrics([a, b, c]);
    expect(got.map((m) => [m.kind, m.sentenceId])).toEqual([
      ["or", "111:1"],
      ["auc", "111:1"],
      ["follow_up", "111:3"],
    ]);
  });

  it("sets unit only for follow_up", () => {
    const got = extractMetrics([sent("AUC 0.80, HR 0.9, n = 5, follow-up of 2 years")]);
    expect(got.map((m) => m.unit)).toEqual([null, null, null, "years"]);
  });

  it("does not depend on a sentence matching search terms", () => {
    expect(extractMetrics([sent("Unrelated words. AUC 0.91")])).toHaveLength(1);
  });
});

function rec(over: Partial<PubmedRecord>): PubmedRecord {
  return {
    pmid: "111",
    title: "T",
    abstract: [],
    mesh: [],
    keywords: [],
    articleTypes: [],
    journal: "J",
    year: 2020,
    retracted: false,
    titleSource: "article",
    ...over,
  };
}
const mesh = (...names: string[]) => names.map((name, i) => ({ code: `D${i}`, name }));

describe("studyType", () => {
  const AT: [string[], string][] = [
    [["Randomized Controlled Trial"], "Randomized controlled trial"],
    [["Meta-Analysis"], "Meta-analysis"],
    [["Systematic Review"], "Systematic review"],
    [["Clinical Trial"], "Clinical trial"],
    [["Review"], "Review"],
    [["Journal Article", "Review", "Clinical Trial"], "Clinical trial"],
    [["Review", "Systematic Review", "Meta-Analysis"], "Meta-analysis"],
    [["Meta-Analysis", "Randomized Controlled Trial"], "Randomized controlled trial"],
    [["randomized controlled trial"], "Randomized controlled trial"],
  ];
  for (const [types, label] of AT) {
    it(`article types ${types.join(" + ")} -> ${label}`, () => {
      expect(studyType(rec({ articleTypes: types }))).toEqual({ label, source: "article_type" });
    });
  }

  const MESH: [string[], string][] = [
    [["Cohort Studies"], "Cohort study"],
    [["Prospective Studies"], "Cohort study"],
    [["Retrospective Studies"], "Cohort study"],
    [["Case-Control Studies"], "Case-control study"],
    [["Cross-Sectional Studies"], "Cross-sectional study"],
    [["Humans", "Retrospective Studies", "Case-Control Studies"], "Case-control study"],
    [["Retrospective Studies", "Cross-Sectional Studies"], "Cross-sectional study"],
  ];
  for (const [names, label] of MESH) {
    it(`MeSH ${names.join(" + ")} -> ${label}`, () => {
      expect(studyType(rec({ mesh: mesh(...names) }))).toEqual({ label, source: "mesh" });
    });
  }

  it("an article type wins over any MeSH term", () => {
    expect(studyType(rec({ articleTypes: ["Randomized Controlled Trial"], mesh: mesh("Cohort Studies") }))).toEqual({
      label: "Randomized controlled trial",
      source: "article_type",
    });
  });

  it("an unlisted article type falls through to MeSH", () => {
    expect(studyType(rec({ articleTypes: ["Journal Article"], mesh: mesh("Cohort Studies") }))).toEqual({
      label: "Cohort study",
      source: "mesh",
    });
  });

  it("gives Not labelled with neither", () => {
    expect(studyType(rec({ articleTypes: ["Journal Article"], mesh: mesh("Humans") }))).toEqual({
      label: "Not labelled",
      source: null,
    });
    expect(studyType(rec({}))).toEqual({ label: "Not labelled", source: null });
  });

  it("ignores the title and keywords", () => {
    expect(studyType(rec({ title: "A randomized cohort study", keywords: ["cohort"] }))).toEqual({
      label: "Not labelled",
      source: null,
    });
  });
});

// SPEC-012 (T-024): observational studies, guidelines, commentary and trial phases. The cases in the
// studyType block above are AC7c and stay unchanged.
describe("studyType: SPEC-012 article types (AC7a)", () => {
  const AT: [string[], string][] = [
    [["Practice Guideline"], "Guideline"],
    [["Guideline"], "Guideline"],
    [["Consensus Development Conference"], "Guideline"],
    [["Editorial"], "Commentary"],
    [["Comment"], "Commentary"],
    [["Letter"], "Commentary"],
    [["Clinical Trial, Phase I"], "Clinical trial"],
    [["Clinical Trial, Phase II"], "Clinical trial"],
    [["Clinical Trial, Phase III"], "Clinical trial"],
    [["Clinical Trial, Phase IV"], "Clinical trial"],
    [["Observational Study"], "Observational study"],
    [["Journal Article", "Clinical Trial, Phase III"], "Clinical trial"],
  ];
  for (const [types, label] of AT) {
    it(`article types ${types.join(" + ")} -> ${label}`, () => {
      expect(studyType(rec({ articleTypes: types }))).toEqual({ label, source: "article_type" });
    });
  }
});

describe("studyType: SPEC-012 order (AC7b)", () => {
  it("a commentary type beats a MeSH design (D1)", () => {
    expect(studyType(rec({ articleTypes: ["Editorial"], mesh: mesh("Cohort Studies") }))).toEqual({
      label: "Commentary",
      source: "article_type",
    });
  });

  it("a guideline type beats a study article type (D1)", () => {
    expect(studyType(rec({ articleTypes: ["Practice Guideline", "Systematic Review"] }))).toEqual({
      label: "Guideline",
      source: "article_type",
    });
  });

  it("Guideline is checked before Commentary (D1)", () => {
    expect(studyType(rec({ articleTypes: ["Editorial", "Practice Guideline"] }))).toEqual({
      label: "Guideline",
      source: "article_type",
    });
  });

  it("a MeSH design beats Observational Study (D2)", () => {
    expect(studyType(rec({ articleTypes: ["Observational Study"], mesh: mesh("Case-Control Studies") }))).toEqual({
      label: "Case-control study",
      source: "mesh",
    });
  });

  it("Observational Study alone gives Observational study (D2)", () => {
    expect(studyType(rec({ articleTypes: ["Journal Article", "Observational Study"], mesh: mesh("Humans") }))).toEqual({
      label: "Observational study",
      source: "article_type",
    });
  });

  it("a randomized controlled trial beats Observational Study (D4)", () => {
    expect(studyType(rec({ articleTypes: ["Observational Study", "Randomized Controlled Trial"] }))).toEqual({
      label: "Randomized controlled trial",
      source: "article_type",
    });
  });
});

// SPEC-010 D4 to D10. Every sentence below is invented for the test; none comes from an abstract.

/** Kind, value, unit and interval of every metric read from one sentence, in output order. */
function read(text: string): Want[] {
  const s = sent(text);
  const got = extractMetrics([s]);
  for (const m of got) expect(s.text.includes(m.raw)).toBe(true);
  return got.map((m) => ({ kind: m.kind, value: m.value, unit: m.unit, interval: m.interval }));
}
const w = (kind: Metric["kind"], value: number, interval: [number, number] | null = null, unit: Metric["unit"] = null): Want => ({
  kind,
  value,
  unit,
  interval,
});
function table(rows: [string, Want[]][]): void {
  for (const [text, want] of rows) {
    it(`${want.length ? "reads" : "reads nothing from"}: ${text}`, () => {
      expect(read(text)).toEqual(want);
    });
  }
}

describe("SPEC-010 D4: thousands written with a space", () => {
  table([
    ["n = 41 207", [w("n", 41207)]],
    ["A total of 9 004 participants", [w("n", 9004)]],
    ["n = 281 320", [w("n", 281320)]],
    ["n = 18 016", [w("n", 18016)]],
    ["1 472 819 patients were included", [w("n", 1472819)]],
    // Negative: a year next to a size is neither a thousands group nor a size
    ["In 2019 412 patients were enrolled", []],
  ]);
});

describe("SPEC-010 D5: sample-size wording", () => {
  table([
    ["2,310 newly diagnosed adult patients were enrolled", [w("n", 2310)]],
    ["The cohort consisted of 845 patients", [w("n", 845)]],
    ["Of the 5120 study participants, 312 developed diabetes.", [w("n", 5120)]],
    ["The study included 2.4 million people", [w("n", 2400000)]],
    ["We included 3 million users", [w("n", 3000000)]],
    ["trials with 12,004 patients and 30,551 controls were included", [w("n", 12004), w("n", 30551)]],
    ["Data from 7,450 recipients were analysed.", [w("n", 7450)]],
    ["Among 3,210 women, 120 had a stroke.", [w("n", 3210)]],
    ["In total, 1,045 men took part.", [w("n", 1045)]],
    ["We enrolled 640 cases.", [w("n", 640)]],
    // Negatives: no number, clause break, study unit or stay count between, and no subgroup via "and"
    ["including 3 trials of patients", []],
    ["comprising 6 studies involving patients", []],
    ["We enrolled 40 sites; patients were adults", []],
    ["patients with 2 prior admissions", []],
    ["patients with 3 admissions in the past year", []],
    ["Sepsis developed in 12 newly admitted patients", []],
    ["Among the 52 patients who died, 12 were women", []],
    ["The study included 2.4 million doses", []],
    ["A total of 300 patients were enrolled, of whom 120 died and 40 patients were readmitted", [w("n", 300)]],
    ["we enrolled 18 years old patients", []],
    // Negatives: a size per arm or per group is not the study size
    ["trials with 30 patients per arm", []],
    ["A total of 40 patients in each group were enrolled", []],
  ]);
});

describe("SPEC-010 D6: breakdowns are not sizes", () => {
  table([
    ["A total of 3 120 new statin users were included (drug A, n = 1 400; drug B, n = 1 720)", [w("n", 3120)]],
    ["Common predictors were age (n = 14), sex (n = 9) and smoking (n = 7)", []],
    ["(n = 412)", [w("n", 412)]],
    ["n=1,204 and N = 80", [w("n", 1204), w("n", 80)]],
    // Negatives for over-dropping: two n values stay; a parenthesis before the cued size is not a breakdown
    ["Two arms: drug (n = 200) and placebo (n = 198)", [w("n", 200), w("n", 198)]],
    ["In the trial (n = 640), a total of 600 patients were randomised", [w("n", 640), w("n", 600)]],
  ]);
});

describe("SPEC-010 D7: a bracketed short name between the name and the value", () => {
  table([
    ["odds ratio [OR] 1.31; 95% CI 1.10-1.52", [w("or", 1.31, [1.1, 1.52])]],
    ["risk ratio (RR) = 0.77, 95% CI [0.65, 0.91]", [w("rr", 0.77, [0.65, 0.91])]],
    ["adjusted subhazard ratio [aSHR] 0·61, 95% CI 0·44-0·85", [w("hr", 0.61, [0.44, 0.85])]],
    ["curve (AUC) was 0.88", [w("auc", 0.88)]],
    ["adjusted hazard ratio [aHR], 0.64 [95% CI 0.52-0.79]", [w("hr", 0.64, [0.52, 0.79])]],
    ["sHR 1.22 [CI, 1.05 to 1.41]", [w("hr", 1.22, [1.05, 1.41])]],
    ["HR 1.20, 95% CI [1.01, 1.42]", [w("hr", 1.2, [1.01, 1.42])]],
    ["area under the curve (AUC) of 0.91", [w("auc", 0.91)]],
    // Negatives: a bracketed name alone, a mismatched name, units, and a curve that is not an AUC
    ["heart rate (HR) 72.5", []],
    ["odds ratio [HR] 1.31", []],
    ["odds ratio [OR] 1.2 mg/day", []],
    ["curve (AUC) was 0.88 mg·h/L", []],
    ["the survival curve was 0.88", []],
  ]);
});

describe("SPEC-010 D8(a-c): several values after one name", () => {
  table([
    [
      "hazard ratios across groups were 1.00, 1.18 (95% CI 1.02-1.37) and 1.52 (95% CI 1.30-1.78)",
      [w("hr", 1.18, [1.02, 1.37]), w("hr", 1.52, [1.3, 1.78])],
    ],
    [
      "C statistics were 0.74 (95% CI 0.72-0.76) for score A and 0.69 (95% CI 0.67-0.71) for score B",
      [w("auc", 0.74, [0.72, 0.76]), w("auc", 0.69, [0.67, 0.71])],
    ],
    ["AUC was 0.81 in development and 0.76 in validation", [w("auc", 0.81), w("auc", 0.76)]],
    ["HR 1.10 (95% CI 0.95-1.27) in T2; T3: 1.45 (95% CI 1.20-1.75)", [w("hr", 1.1, [0.95, 1.27]), w("hr", 1.45, [1.2, 1.75])]],
    ["odds ratios for the two doses were 1.32 (1.10-1.58) and 1.71 (1.40-2.09)", [w("or", 1.32, [1.1, 1.58]), w("or", 1.71, [1.4, 2.09])]],
    ["the AUROC in external testing decreased to 0.71 (95% CI 0.66-0.76)", [w("auc", 0.71, [0.66, 0.76])]],
    ["C statistics were 0.74 and 0.69", [w("auc", 0.74), w("auc", 0.69)]],
    // Negatives: list values without an interval, values outside the AUC rules, units, other names and quantities
    ["OR 1.40 (1.10-1.80) and 1.25 for women", [w("or", 1.4, [1.1, 1.8])]],
    ["hazard ratios were 1.20 and 1.45", []],
    ["The hazard ratio in the matched cohort was 1.30", []],
    ["the AUROC in external testing decreased to 0.71", []],
    ["C statistics were 0.74 and 0.45", [w("auc", 0.74)]],
    ["AUC was 0.81 in development and 0.4 in validation", [w("auc", 0.81)]],
    ["HR 0.80 (0.70-0.90), 12.5 (10.1-14.2) months", [w("hr", 0.8, [0.7, 0.9])]],
    ["OR 1.5 (1.2-1.9), HR: 1.3 (1.1-1.5)", [w("or", 1.5, [1.2, 1.9]), w("hr", 1.3, [1.1, 1.5])]],
    ["HR 1.20 (1.05-1.37) and the mean difference was 2.10 (1.50-2.90)", [w("hr", 1.2, [1.05, 1.37])]],
    ["HR 1.20 (1.05-1.37) vs 1.45 (1.20-1.75)", [w("hr", 1.2, [1.05, 1.37])]],
  ]);
});

describe("SPEC-010 D8(d): a ratio kind carried across sentences of one abstract", () => {
  const kinds = (texts: string[], pmid = "222") =>
    extractMetrics(texts.map((t, i) => sent(t, i + 1, pmid))).map((m) => [m.kind, m.value, m.sentenceId]);
  const S1 = "Mortality was higher with drug A (HR, 1.42; 95% CI, 1.20-1.68).";
  const S2 = "Readmission was also higher (1.25; 1.05-1.49).";
  const S3 = "Stroke followed the same pattern (1.25; 1.05-1.49).";

  it("three sentences give three hr values", () => {
    expect(kinds([S1, S2, S3])).toEqual([
      ["hr", 1.42, "222:1"],
      ["hr", 1.25, "222:2"],
      ["hr", 1.25, "222:3"],
    ]);
  });
  it("an OR named in sentence 2 stops the carry: the sentence-3 value is not hr", () => {
    const got = kinds([S1, "The OR for readmission was 1.30 (1.10-1.54).", S3]);
    expect(got).toEqual([
      ["hr", 1.42, "222:1"],
      ["or", 1.3, "222:2"],
    ]);
  });
  it("the carry also accepts an en dash, `to` and middle-dot decimals", () => {
    expect(kinds([S1, "Then (1·25; 1·05–1·49) and (1.30 ; 1.10 to 1.54)."]).slice(1)).toEqual([
      ["hr", 1.25, "222:2"],
      ["hr", 1.3, "222:2"],
    ]);
  });
  // Negatives
  it("does not cross into another abstract", () => {
    const got = extractMetrics([sent(S1, 1, "222"), sent(S2, 2, "333")]);
    expect(got.map((m) => m.kind)).toEqual(["hr"]);
  });
  it("needs the kind first written as `<v>; <interval>`", () => {
    expect(kinds(["Mortality was higher (HR 1.42 (1.20-1.68)).", S2])).toEqual([["hr", 1.42, "222:1"]]);
  });
  it("needs an earlier sentence: a value before any named kind is left out", () => {
    expect(kinds([S2, S1])).toEqual([["hr", 1.42, "222:2"]]);
  });
  it("leaves out an inconsistent interval", () => {
    expect(kinds([S1, "Readmission (1.25; 1.30-1.49)."])).toEqual([["hr", 1.42, "222:1"]]);
  });
  it("leaves out a different shape: a value with a plain interval", () => {
    expect(kinds([S1, "Readmission (1.25, 1.05-1.49)."])).toEqual([["hr", 1.42, "222:1"]]);
  });
});

describe("SPEC-010 D9: follow-up wording", () => {
  table([
    ["followed for a median of 6.2 years", [w("follow_up", 6.2, null, "years")]],
    ["followed up for 18 months", [w("follow_up", 18, null, "months")]],
    ["a mean 9-month follow-up period", [w("follow_up", 9, null, "months")]],
    // Fix round 1 (I2): the compound form needs median or mean right before it
    ["after a 30-day follow-up", []],
    ["maximum follow-up of 10 years", []],
    // Negatives
    ["followed for a maximum of 10 years", []],
    ["followed for up to 12 years", []],
    ["followed for 2 to 3 years", []],
    ["a maximum 10-year follow-up", []],
    ["a 2- to 5-year follow-up", []],
  ]);
});

describe("SPEC-010 AC10: precision guards still hold", () => {
  table([
    ["HR 72 bpm", []],
    ["OR 1.2 mg/day", []],
    ["OR 1.40 (1.10-1.80) and 1.25", [w("or", 1.4, [1.1, 1.8])]],
    ["hazard ratios were 1.20 (1.05-1.37) and 2.5 (1.1-1.9)", [w("hr", 1.2, [1.05, 1.37])]],
    ["hazard ratios were 1.20 (1.05-1.37) and 1.45 mg (1.20-1.75)", [w("hr", 1.2, [1.05, 1.37])]],
  ]);
});

// SPEC-010 fix round 1: every input the Task B review lists under C1, C2 and I1 to I4, with the expected output.
describe("SPEC-010 fix C1: a list does not cross a measure name, a unit or a rate", () => {
  table([
    ["AUC 0.88 (0.84-0.92); sensitivity, 0.81 (0.75-0.86); specificity, 0.79 (0.72-0.85)", [w("auc", 0.88, [0.84, 0.92])]],
    ["AUC 0.88, sensitivity: 0.81, specificity: 0.79", [w("auc", 0.88)]],
    ["C-index 0.78, calibration slope: 0.95", [w("auc", 0.78)]],
    ["HR 1.20 (1.05-1.37); mean difference: 2.10 (1.50-2.90)", [w("hr", 1.2, [1.05, 1.37])]],
    ["HR 1.20 (1.05-1.37); mean BMI, 27.4 (26.1-28.7)", [w("hr", 1.2, [1.05, 1.37])]],
    ["HR 1.30 (1.10-1.50); incidence rate, 12.5 (10.1-14.9) per 1000 person-years", [w("hr", 1.3, [1.1, 1.5])]],
    ["HR 0.75 (0.60-0.90), median survival: 14.2 (12.1-16.3)", [w("hr", 0.75, [0.6, 0.9])]],
    ["OR 2.10 (1.50-2.90); NNT, 12.5 (8.1-20.3)", [w("or", 2.1, [1.5, 2.9])]],
    // DECISION-IRR-IS-RR-20261207: IRR is a ratio of its own (rr). The C1 property holds: 1.30 is not a second HR.
    ["HR 1.20 (1.05-1.37); IRR, 1.30 (1.10-1.50)", [w("hr", 1.2, [1.05, 1.37]), w("rr", 1.3, [1.1, 1.5])]],
    ["HR 1.30 (1.10-1.50), and 4.2 (3.1-5.3) per 1000 person-years", [w("hr", 1.3, [1.1, 1.5])]],
    ["AUC 0.88 (0.84-0.92) with sensitivity, 0.81 (0.75-0.86)", [w("auc", 0.88, [0.84, 0.92])]],
    // A plain model tag still lets an AUC go without an interval
    ["AUC 0.88 for model A and 0.62 for model B", [w("auc", 0.88), w("auc", 0.62)]],
  ]);
});

describe("SPEC-010 fix C2: no verb or link between a size and its people word", () => {
  table([
    ["A total of 25 physicians recruited patients from primary care.", []],
    ["A total of 18 clinics enrolled patients between 2015 and 2019.", []],
    ["including 14 RCTs enrolled patients", []],
    ["A total of 40 investigators treated women", []],
    ["A total of 12 deaths occurred among patients receiving drug A.", []],
    ["The analysis included 45 deaths among patients with sepsis.", []],
    ["We included 23 papers about patients with asthma.", []],
    // An adverb before a participle is still an adjective phrase
    ["12 previously treated patients were enrolled", [w("n", 12)]],
  ]);
});

describe("SPEC-010 fix I1: the carry has unit guards, needs an outcome before it, and stops at any other kind", () => {
  const kinds = (texts: string[]) =>
    extractMetrics(texts.map((t, i) => sent(t, i + 1, "222"))).map((m) => [m.kind, m.value, m.sentenceId]);
  const S1 = "Mortality was higher (HR, 1.42; 95% CI, 1.20-1.68).";
  const ROWS: [string, (string | number)[][]][] = [
    ["Length of stay was longer (4.5; 3.0-6.0) days.", []],
    ["Weight rose (2.4; 1.1-3.7) kg.", []],
    ["Stroke (1.25; 1.05-1.49) per 1000 person-years.", []],
    ["Median survival was 14.2 months (14.2; 12.1-16.3).", []],
    ["The AUC was 0.81 (0.78; 0.75-0.84).", [["auc", 0.81, "222:2"]]],
    ["Mean age was (54.2; 50.1-58.3) years.", []],
  ];
  for (const [text, more] of ROWS) {
    it(`after an hr sentence: ${text}`, () => {
      expect(kinds([S1, text])).toEqual([["hr", 1.42, "222:1"], ...more]);
    });
  }
  it("a named AUC stops the carry for later sentences", () => {
    expect(kinds([S1, "The AUC was 0.81.", "Stroke followed the same pattern (1.25; 1.05-1.49)."])).toEqual([
      ["hr", 1.42, "222:1"],
      ["auc", 0.81, "222:2"],
    ]);
  });
});

describe("SPEC-010 fix I2: the compound follow-up form needs median or mean", () => {
  table([
    ["Patients with a minimum of 12-month follow-up were included.", []],
    ["Patients with at least 2-year follow-up were included.", []],
    ["Patients with ≥2-year follow-up were included.", []],
    ["patients with more than 5-year follow-up", []],
    ["Recurrence at 1-year follow-up was 12%; median follow-up was 3.4 years.", [w("follow_up", 3.4, null, "years")]],
    ["Outcomes were assessed at 6-month follow-up.", []],
    ["a 12-month follow-up visit", []],
  ]);
});

describe("SPEC-010 fix I3: no thousands group after a time or phase word", () => {
  table([
    ["In phase 2 120 patients were enrolled.", [w("n", 120)]],
    ["By month 6 120 patients were randomised.", [w("n", 120)]],
    ["At week 12 340 patients were analysed.", [w("n", 340)]],
  ]);
});

describe("SPEC-010 fix I4: with and among do not read arm or subgroup counts", () => {
  table([
    ["Drug A was compared with 1,204 patients who received placebo.", []],
    ["Outcomes were better compared with 120 patients in the control arm.", []],
    ["Treatment was associated with 15 patients discontinuing.", []],
    ["Hospitals with 200 patients or more were included.", []],
    ["Mortality was 12% among 845 patients aged 80 years or older.", []],
  ]);
});

// SPEC-010 fix round 2: re-review findings C2 and N1, and controller rulings m1 to m4.
describe("SPEC-010 fix round 2, C2: a plural noun followed by more words in the gap counts something else", () => {
  table([
    ["A total of 25 physicians prospectively recruited patients from primary care.", []],
    ["A total of 18 clinics consecutively enrolled patients between 2015 and 2019.", []],
    ["A total of 40 investigators directly treated women", []],
    ["In total, 40 ICUs prospectively enrolled adults.", []],
    ["A total of 12 GPs only recruited patients", []],
  ]);
});

describe("SPEC-010 fix round 2, N1: participial adjectives count again", () => {
  table([
    ["A total of 1,204 hospitalized patients were included.", [w("n", 1204)]],
    ["We enrolled 845 HIV-infected adults.", [w("n", 845)]],
    ["A total of 3,120 vaccinated participants were included.", [w("n", 3120)]],
    ["We included 412 untreated patients.", [w("n", 412)]],
    ["A total of 500 consecutive hospitalized adults were enrolled.", [w("n", 500)]],
    ["1,204 matched patients were analysed.", [w("n", 1204)]],
    ["A total of 220 critically ill ventilated patients were enrolled.", [w("n", 220)]],
    ["We included 640 insured adults.", [w("n", 640)]],
    ["We enrolled 500 patients and 120 matched controls.", [w("n", 500), w("n", 120)]],
  ]);
});

describe("SPEC-010 fix round 2, m1: spelled-out measure names are not list labels", () => {
  table([
    ["AUC 0.88 (0.84-0.92); with positive predictive value, 0.81 (0.75-0.86)", [w("auc", 0.88, [0.84, 0.92])]],
    ["HR 1.20 (1.05-1.37); for systolic pressure, 132.5 (128.1-136.9)", [w("hr", 1.2, [1.05, 1.37])]],
    ["HR 1.20 (1.05-1.37) for death; for the kappa, 0.81 (0.75-0.86)", [w("hr", 1.2, [1.05, 1.37])]],
  ]);
});

describe("SPEC-010 fix round 2, m2 and m3: lab units, per-number rates and implausible ratios stop lists and the carry", () => {
  table([
    ["HR 1.20 (1.05-1.37) in men and 5.40 (5.10-5.70) mmol/L in women", [w("hr", 1.2, [1.05, 1.37])]],
    ["HR 1.20 (1.05-1.37) in men and 12.5 (10.1-14.9)/1000 person-years in women", [w("hr", 1.2, [1.05, 1.37])]],
    ["hazard ratios were 1.20 (1.05-1.37) and 24.5 (21.0-28.0)", [w("hr", 1.2, [1.05, 1.37])]],
    ["hazard ratios were 1.20 (1.05-1.37) and 9.80 (1.10-60.00)", [w("hr", 1.2, [1.05, 1.37])]],
  ]);
  const kinds = (texts: string[]) =>
    extractMetrics(texts.map((t, i) => sent(t, i + 1, "222"))).map((m) => [m.kind, m.value, m.sentenceId]);
  const S1 = "Mortality was higher (HR, 1.42; 95% CI, 1.20-1.68).";
  for (const text of [
    "Glucose fell (5.40; 5.10-5.70) mmol/L.",
    "Stroke (1.25; 1.05-1.49)/1000 person-years.",
    "Mean age was higher in women (54.2; 50.1-58.3).",
    "Mean age in years (54.2; 50.1-58.3).",
  ]) {
    it(`after an hr sentence, carries nothing from: ${text}`, () => {
      expect(kinds([S1, text])).toEqual([["hr", 1.42, "222:1"]]);
    });
  }
});

describe("SPEC-010 fix round 2, m4: no thousands group after a cohort, group or age word", () => {
  table([
    ["aged 45 120 patients were enrolled", [w("n", 120)]],
    ["In cohort 2 120 patients were enrolled", [w("n", 120)]],
    ["In group 1 340 patients were enrolled", [w("n", 340)]],
  ]);
});

// Regression: ISSUE-014 open findings for the M1-metrics round (T-017 Task B), plus the
// "patients with <condition>" miss found 2026-12-05. Made-up sentences only; never the frozen third set.
describe("M1-metrics fixes: sample size around disease names (ISSUE-014)", () => {
  describe("a number that is part of a disease or stage name is not a size (precision)", () => {
    table([
      ["Type 2 diabetes patients were enrolled.", []],
      ["Stage 3 cancer patients were enrolled.", []],
      ["A total of 312 type 2 diabetes patients were included.", [w("n", 312)]],
    ]);
  });
  describe("N2: a singular disease name ending in -s inside the gap is not a counted plural (recall)", () => {
    table([
      ["We enrolled 500 diabetes mellitus patients.", [w("n", 500)]],
      // Still refused (fix C2): a real plural noun in the gap counts that noun
      ["25 physicians prospectively recruited patients.", []],
    ]);
  });
  describe("an enrolment cue after `with <condition>` still cues the size (recall)", () => {
    table([
      ["312 patients with type 2 diabetes were included.", [w("n", 312)]],
      ["We enrolled 500 patients with diabetes mellitus.", [w("n", 500)]],
      // Still refused: no enrolment cue anywhere
      ["312 patients with type 2 diabetes had higher HbA1c.", []],
    ]);
  });
});

// Regression: ISSUE-014 row 13, second-set fix round (2026-12-07, P1 and P2). Made-up sentences only;
// never the frozen third set.
describe("Set-2 fixes P1: arm counts that add up to a total are breakdowns, not sizes (precision)", () => {
  const sizes = (texts: string[], pmid = "444") =>
    extractMetrics(texts.map((t, i) => sent(t, i + 1, pmid)))
      .filter((m) => m.kind === "n")
      .map((m) => [m.value, m.sentenceId]);

  it("drops the arm counts when the total comes first", () => {
    expect(sizes(["A total of 30,318 patients were included.", "Drug A (n = 10,118) vs placebo (n = 20,200) were compared."]))
      .toEqual([[30318, "444:1"]]);
  });
  it("drops the arm counts when the total comes after them", () => {
    expect(sizes(["Drug A (n = 10,118) vs placebo (n = 20,200) were compared.", "Overall, 30,318 patients were included."]))
      .toEqual([[30318, "444:2"]]);
  });
  it("drops them when the total is written as n = in another sentence", () => {
    expect(sizes(["We included 600 patients (n = 600).", "Drug A (n = 250) and drug B (n = 350)."])).toEqual([[600, "444:1"]]);
  });
  // Still read: counts with no matching total
  it("keeps arm counts when no total is found", () => {
    expect(sizes(["Drug A (n = 250) vs placebo (n = 350) were compared."])).toEqual([[250, "444:1"], [350, "444:1"]]);
  });
  it("keeps arm counts that don't add up to the total", () => {
    expect(sizes(["A total of 1,000 patients were included.", "Drug A (n = 250) vs placebo (n = 350) were compared."]))
      .toEqual([[1000, "444:1"], [250, "444:2"], [350, "444:2"]]);
  });
  it("keeps group sizes in a pooled analysis with no total", () => {
    expect(sizes(["Trials (4 trials, n = 458 002) and cohorts (2 studies, n = 436 927) were pooled."]))
      .toEqual([[458002, "444:1"], [436927, "444:1"]]);
  });
  it("does not use a total from another abstract", () => {
    const got = extractMetrics([sent("A total of 600 patients were included.", 1, "555"), sent("Drug A (n = 250) and drug B (n = 350).", 1, "666")]);
    expect(got.filter((m) => m.kind === "n").map((m) => m.value)).toEqual([600, 250, 350]);
  });
});

describe("Set-2 fixes P2: an AUC written only as a range is not a value (precision)", () => {
  table([
    ["Only 40% of the models reported discrimination (AUC 0.60-0.99).", []],
    ["Discrimination varied widely (AUC 0.60–0.99).", []],
    ["The AUC 0.60-0.99 across studies.", []],
    // Still read: a value with its interval in brackets, and a plain value
    ["AUC 0.71 (0.69-0.73)", [w("auc", 0.71, [0.69, 0.73])]],
    ["AUC 0.705 (95% CI 0.69-0.72)", [w("auc", 0.705, [0.69, 0.72])]],
    ["The AUC was 0.60.", [w("auc", 0.6)]],
  ]);
});

// Regression: ISSUE-014 row 15, second-set recall round (2026-12-07, shapes A to F). Made-up sentences only;
// never the frozen third set.
describe("Set-2 fixes A: a sentence that opens with `Of <n> <people>` gives the size (recall)", () => {
  table([
    ["Of 1250 patients who underwent screening, 610 were assigned to drug A.", [w("n", 1250)]],
    ["Of 2,431,560 adults with type 2 diabetes, 18,204 (0.7%) had a stroke.", [w("n", 2431560)]],
    // Still refused: a subgroup introduced by `these`, and `of` in the middle of a sentence
    ["Of these 40 patients, 12 relapsed.", []],
    ["Overall, 12 of 40 patients relapsed.", []],
  ]);
});

describe("Set-2 fixes B: sizes written in millions (recall)", () => {
  table([
    ["The analysis included 40 cohorts and more than 3 million patients.", [w("n", 3000000)]],
    ["A registry study (2 cohorts, n = 2.6 million) was added.", [w("n", 2600000)]],
  ]);
});

describe("Set-2 fixes C: `n =` after a count of studies is a pooled size, even three times (recall)", () => {
  table([
    [
      "Pooled data came from 12 trials (n = 48 210), 20 cohorts (n = 1 204 556) and 6 registries (n = 310 990).",
      [w("n", 48210), w("n", 1204556), w("n", 310990)],
    ],
    [
      "Tests performed well in pooled data (14 studies, n = 45 403) (sensitivity, 0.81), (5 studies, n = 12 610) and (2 studies, n = 3504).",
      [w("n", 45403), w("n", 12610), w("n", 3504)],
    ],
    // Still refused (SPEC-010 D6(b)): three counts of items with no study count before them
    ["Common predictors were age (n = 14), sex (n = 9) and smoking (n = 7)", []],
  ]);
});

describe("Set-2 fixes D: follow-up wording (recall)", () => {
  table([
    ["After a median of 4.2 years, 120 events occurred.", [w("follow_up", 4.2, null, "years")]],
    ["During 2.5 years, 410 patients had a stroke.", [w("follow_up", 2.5, null, "years")]],
    ["Patients had 120 000 person-years of follow-up (median [IQR] of 210 [90-400] days).", [w("follow_up", 210, null, "days")]],
    // Still refused: a time point, not a follow-up length
    ["After 2 years, mortality was 10%.", []],
    ["During the first 2 years, 30 patients relapsed.", []],
  ]);
});

// Regression (ISSUE-014, set-1 re-score 2026-12-07): AFTER_MEDIAN and FOLLOW_UP both matched one follow-up, so it came out twice.
describe("Set-2 fixes D: one value per follow-up (regression: double match)", () => {
  table([
    ["After a median follow-up of 5.4 years (IQR 2.1-8.0), 310 events occurred.", [w("follow_up", 5.4, null, "years")]],
    ["At a mean follow-up of 3·1 years, 85 events occurred.", [w("follow_up", 3.1, null, "years")]],
    // Two different follow-ups in one sentence still give two values
    ["After a median of 4.2 years in arm A and a median follow-up of 3.8 years in arm B, 120 events occurred.", [
      w("follow_up", 4.2, null, "years"),
      w("follow_up", 3.8, null, "years"),
    ]],
  ]);
});

describe("Set-2 fixes E: more ratio names (recall)", () => {
  table([
    ["Screening lowered mortality (incidence rate ratio, 0.81 [95% CI, 0.70-0.94]).", [w("rr", 0.81, [0.7, 0.94])]],
    [
      "Mortality fell (relative risk at 10 years, 0.88 [95% CI, 0.80-0.97]; relative risk at 20 years, 0.79 [95% CI, 0.66-0.95]).",
      [w("rr", 0.88, [0.8, 0.97]), w("rr", 0.79, [0.66, 0.95])],
    ],
    // Still refused: a rate, not a ratio
    ["The incidence rate was 0.74 per 1000 person-years.", []],
  ]);
});

describe("Set-2 fixes F: an AUC written as a percentage (recall)", () => {
  table([
    ["The AUC was 72.4% (70.1-74.6%).", [w("auc", 0.724, [0.701, 0.746])]],
    // Still refused: a change in AUC, not its value
    ["The AUC increased by 12.5%.", []],
  ]);
});

// Regression (ISSUE-014 row 20, T-017 independent review 2026-12-08): rules broader than their tests.
describe("Review fixes 1: a time to an event is not a follow-up (regression: AFTER_MEDIAN)", () => {
  table([
    ["Relapse occurred after a median of 8.0 months.", []],
    ["Patients were extubated at a median of 3 days.", []],
    ["Death occurred at a mean of 14 months after diagnosis.", []],
    // Still read: the phrase opening the sentence, or naming follow-up
    ["After a median of 4.2 years, 120 events occurred.", [w("follow_up", 4.2, null, "years")]],
    ["Events were counted after a median follow-up of 3.8 years.", [w("follow_up", 3.8, null, "years")]],
  ]);
});

describe("Review fixes 2: a percentage change in AUC is not an AUC (regression: AUC_PERCENT)", () => {
  table([
    ["The AUC was 72.4% higher in the fed state.", []],
    ["AUC: 55.0% of the variance was explained.", []],
    // Still read
    ["The AUC was 72.4% (95% CI 70.1-74.6%).", [w("auc", 0.724, [0.701, 0.746])]],
  ]);
});

describe("Review fixes 3: an AUC range is not a value (regression: P2 paths)", () => {
  table([
    ["The AUCs were 0.60-0.99 across studies.", []],
    ["Discrimination was good (AUC 60.5%-89.9%).", []],
  ]);
});

describe("Review fixes 4: the study-count exemption covers only its own entries (regression: fix C)", () => {
  table([
    ["In 14 studies (n = 4000), predictors were age (n = 14), sex (n = 9) and smoking (n = 7).", [w("n", 4000)]],
    // Second review nit 1: a number that labels an entry (an age, a stage, a year) is not a repeated study count
    ["In 14 studies (n = 4000), predictors were age 65 (n = 14), stage 3 (n = 9) and grade 2 (n = 7).", [w("n", 4000)]],
    ["Data came from 12 studies (n = 900) collected in 2019 (n = 300), 2020 (n = 280) and 2021 (n = 250).", [w("n", 900)]],
    // Still read: later entries that repeat the count without the word "studies" (dev re-score, 2026-12-08)
    [
      "The review included 12 studies (n = 4000) on benefits, 20 (n = 9000) on accuracy, and 31 (n = 15000) on harms.",
      [w("n", 4000), w("n", 9000), w("n", 15000)],
    ],
  ]);
});

describe("Review fixes 5: equal arms that add up to a total are breakdowns (regression: P1 after dedupe)", () => {
  const sizes = (texts: string[]) =>
    extractMetrics(texts.map((t, i) => sent(t, i + 1, "555")))
      .filter((m) => m.kind === "n")
      .map((m) => [m.value, m.sentenceId]);
  it("drops two equal arm counts", () => {
    expect(sizes(["A total of 600 patients were included.", "Drug A (n = 300) vs placebo (n = 300) were compared."]))
      .toEqual([[600, "555:1"]]);
  });
  // Still read: one size alone in its sentence, even when it is half a total
  it("keeps a single size that is half a total", () => {
    expect(sizes(["A total of 600 patients were included.", "Drug A (n = 300) was given in the first phase."]))
      .toEqual([[600, "555:1"], [300, "555:2"]]);
  });
});

describe("Review fixes 6: a heart rate ratio is not a rate ratio (regression: rr names)", () => {
  table([
    ["The heart rate ratio was 1.25.", []],
    ["The pulse rate ratio was 1.10.", []],
    // Still read
    ["Mortality fell (rate ratio, 0.81; 95% CI, 0.70-0.94).", [w("rr", 0.81, [0.7, 0.94])]],
  ]);
});
