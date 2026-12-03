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
