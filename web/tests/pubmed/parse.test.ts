// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { PubmedFormatError, parsePubmed } from "@/lib/pubmed/parse";

function fixture(name: string): string {
  return readFileSync(join(process.cwd(), "tests", "fixtures", name), "utf8");
}

// Expected values below were worked out by hand from pubmed_efetch.xml and PaperGraph's parse_pubmed
// (ingest/parse.py), without running PaperGraph. Every abstract in that file has the same three parts.
const BACKGROUND = "Thirty-day readmission after heart failure discharge is common and costly (synthetic).";
const METHODS = "We trained a readmission model on an invented discharge cohort.";
const RESULTS = "The model showed moderate discrimination in this made-up example.";

const SHARED: { pmid: string; year: number | null; journal: string; title: string; mesh: string[] }[] = [
  { pmid: "90000001", year: 2021, journal: "Journal of Invented Cardiology", title: "Gradient boosting for 30-day heart failure readmission in a regional network (synthetic)", mesh: ["Heart Failure", "Patient Readmission", "Machine Learning"] },
  { pmid: "90000002", year: 2022, journal: "Synthetic Methods in Cardiology", title: "An open-source readmission risk score for heart failure discharges (synthetic)", mesh: ["Heart Failure", "Risk Assessment"] },
  { pmid: "90000003", year: 2020, journal: "Invented Health Informatics", title: "Nested modelling sections for heart failure readmission prediction (synthetic)", mesh: ["Heart Failure", "Patient Readmission"] },
  { pmid: "90000004", year: null, journal: "Undated Journal of Examples", title: "Readmission prediction without a recorded publication year (synthetic)", mesh: ["Heart Failure"] },
  { pmid: "90000005", year: 2023, journal: "Proceedings of Invented Cardiology", title: "Abstract-only report on heart failure readmission prediction (synthetic)", mesh: ["Heart Failure", "Patient Readmission"] },
  { pmid: "90000006", year: 2019, journal: "Journal of Invented Cardiology", title: "Materials-and-methods titled sections in a readmission model study (synthetic)", mesh: ["Heart Failure", "Logistic Models"] },
  { pmid: "90000007", year: 2024, journal: "Synthetic Population Health", title: "Social factors and 30-day heart failure readmission (synthetic)", mesh: ["Heart Failure", "Social Determinants of Health"] },
  { pmid: "90000008", year: 2019, journal: "Invented Geriatric Cardiology", title: "Readmission after heart failure in an older invented cohort (synthetic)", mesh: ["Heart Failure", "Aged"] },
  { pmid: "90000009", year: 2025, journal: "Synthetic Methods in Cardiology", title: "Pipeline code on GitLab for a readmission model (synthetic)", mesh: ["Heart Failure", "Software"] },
  { pmid: "90000010", year: 2026, journal: "Invented Health Informatics", title: "Calibration of a heart failure readmission model across sites (synthetic)", mesh: ["Heart Failure", "Calibration"] },
];

describe("parsePubmed: shared fixture (AC4)", () => {
  const records = parsePubmed(fixture("pubmed_efetch.xml"));

  it("returns the ten articles in file order", () => {
    expect(records.map((r) => r.pmid)).toEqual(SHARED.map((s) => s.pmid));
  });

  for (const want of SHARED) {
    it(`matches the Python parser for ${want.pmid}`, () => {
      const r = records.find((x) => x.pmid === want.pmid);
      expect(r).toBeDefined();
      expect(r!.title).toBe(want.title);
      expect(r!.year).toBe(want.year);
      expect(r!.journal).toBe(want.journal);
      expect(r!.mesh.map((m) => m.name)).toEqual(want.mesh);
      expect(r!.abstract).toEqual([
        { label: "Background", text: BACKGROUND },
        { label: "Methods", text: METHODS },
        { label: "Results", text: RESULTS },
      ]);
      expect(r!.retracted).toBe(false);
      expect(r!.keywords).toEqual([]);
      expect(r!.articleTypes).toEqual([]);
    });
  }

  it("reads the MeSH UI as the code", () => {
    expect(records[0].mesh[0]).toEqual({ code: "D00000", name: "Heart Failure" });
    expect(records[0].mesh[1]).toEqual({ code: "D00001", name: "Patient Readmission" });
  });
});

describe("parsePubmed: edge cases", () => {
  const records = parsePubmed(fixture("pubmed_edge_cases.xml"));
  const by = (pmid: string) => records.find((r) => r.pmid === pmid)!;

  it("returns every article, and reads only article fields (not the reference list)", () => {
    expect(records.map((r) => r.pmid)).toEqual([
      "91000001", "91000002", "91000003", "91000004", "91000005", "91000006", "91000007", "91000008", "91000009",
      "91000010", "91000011", "91000012", "91000013",
    ]);
  });

  it("keeps a record with no abstract, MeSH, keywords or types", () => {
    const r = by("91000001");
    expect(r.title).toBe("A record with no abstract, no MeSH terms and no keywords (synthetic)");
    expect(r.abstract).toEqual([]);
    expect(r.mesh).toEqual([]);
    expect(r.keywords).toEqual([]);
    expect(r.articleTypes).toEqual([]);
    expect(r.year).toBe(2020);
    expect(r.retracted).toBe(false);
  });

  it("reads labels, unlabelled parts, empty parts, whitespace, MeSH, keywords and types", () => {
    const r = by("91000002");
    expect(r.abstract).toEqual([
      { label: "Background", text: "Invented background sentence." },
      { label: null, text: "An unlabelled invented sentence." },
      { label: "Conclusions", text: "Invented conclusion with odd spacing." },
    ]);
    expect(r.mesh).toEqual([
      { code: "D00010", name: "Invented Condition" },
      // MajorTopicYN="Y" on the descriptor in the fixture; SPEC-037 D1 keeps the flag.
      { code: "D00011", name: "Invented Drug", major: true },
    ]);
    expect(r.keywords).toEqual(["invented keyword", "second keyword"]);
    expect(r.articleTypes).toEqual(["Journal Article", "Randomized Controlled Trial"]);
  });

  // Final M2 review, Important 3 (ACCEPT-SPEC-025-20261211): <sup> and <sub> keep their meaning as ^ and _,
  // so "10<sup>3</sup>" is never shown as the number 103. <i> and other markup still flatten.
  it("returns plain text for <i>, and writes <sup> as ^ and <sub> as _ (regression: superscripts flattened)", () => {
    const r = by("91000003");
    expect(r.title).toBe("Effect of invented gene on CO_2 levels (synthetic)");
    expect(r.abstract).toEqual([{ label: "Results", text: "The value was 5 x 10^3 for E. invented samples." }]);
    expect(r.title).not.toMatch(/[<>]/);
    expect(r.abstract[0].text).not.toMatch(/[<>]/);
  });

  it("takes the year from a MedlineDate, and null when there is none", () => {
    expect(by("91000004").year).toBe(2018);
    expect(by("91000005").year).toBeNull();
  });

  it("marks a paper retracted by its 'Retracted Publication' type", () => {
    expect(by("91000006").retracted).toBe(true);
  });

  it("marks a paper retracted by a RetractionIn link", () => {
    expect(by("91000007").retracted).toBe(true);
  });

  it("does not mark the retraction notice itself as retracted", () => {
    const notice = by("91000008");
    expect(notice.articleTypes).toEqual(["Retraction of Publication"]);
    expect(notice.retracted).toBe(false);
  });

  it("ignores the pmid and ids inside reference lists", () => {
    expect(by("91000009").pmid).toBe("91000009");
  });
});

// SPEC-012 D5, D6 (AC12, T-024): PubMed writes "[Not Available]." when an article has no English title.
describe("parsePubmed: missing English title", () => {
  const records = parsePubmed(fixture("pubmed_edge_cases.xml"));
  const by = (pmid: string) => records.find((r) => r.pmid === pmid)!;

  it("uses the VernacularTitle, whitespace collapsed, with titleSource vernacular", () => {
    expect(by("91000010").title).toBe("Étude inventée sur l'insuffisance cardiaque (synthétique).");
    expect(by("91000010").titleSource).toBe("vernacular");
  });

  it("without a VernacularTitle, says so plainly, with titleSource missing", () => {
    expect(by("91000011").title).toBe("Title not available in English");
    expect(by("91000011").titleSource).toBe("missing");
  });

  it("catches '[not available]' in any case and without the full stop", () => {
    expect(by("91000012").title).toBe("Erfundene Studie zur Herzinsuffizienz (synthetisch).");
    expect(by("91000012").titleSource).toBe("vernacular");
  });

  it("leaves a normal title unchanged, with titleSource article", () => {
    for (const pmid of ["91000001", "91000003", "91000009"]) expect(by(pmid).titleSource).toBe("article");
    expect(by("91000003").title).toBe("Effect of invented gene on CO_2 levels (synthetic)");
    for (const r of parsePubmed(fixture("pubmed_efetch.xml"))) expect(r.titleSource).toBe("article");
  });

  it("keeps an English title over a VernacularTitle when both exist (review nit 1)", () => {
    expect(by("91000013").title).toBe("[Invented translated title on heart failure (synthetic)].");
    expect(by("91000013").titleSource).toBe("article");
  });

  it("never shows PubMed's placeholder text", () => {
    for (const r of records) expect(r.title).not.toMatch(/not available\]/i);
  });
});

describe("parsePubmed: superscripts and subscripts (final M2 review, Important 3)", () => {
  const xml = (abstract: string) =>
    `<?xml version="1.0"?><PubmedArticleSet><PubmedArticle><MedlineCitation><PMID>92000001</PMID><Article>` +
    `<Journal><Title>Invented Journal</Title></Journal><ArticleTitle>Synthetic title</ArticleTitle>` +
    `<Abstract><AbstractText>${abstract}</AbstractText></Abstract></Article></MedlineCitation></PubmedArticle></PubmedArticleSet>`;
  const text = (abstract: string) => parsePubmed(xml(abstract))[0].abstract[0].text;

  it("keeps a negative exponent and a unit power apart from the number", () => {
    expect(text("P = 2 \u00d7 10<sup>\u22128</sup> and 100 \u00d7 10<sup>9</sup>/L (synthetic)")).toBe(
      "P = 2 \u00d7 10^\u22128 and 100 \u00d7 10^9/L (synthetic)",
    );
  });

  it("marks a superscript nested in italics, and trims spaces inside the tag", () => {
    expect(text("<i>k<sup> 2 </sup></i> rose (synthetic)")).toBe("k^2 rose (synthetic)");
  });

  it("drops an empty superscript instead of leaving a bare caret", () => {
    expect(text("value 10<sup></sup> (synthetic)")).toBe("value 10 (synthetic)");
  });
});

describe("parsePubmed: bad input", () => {
  it("throws PubmedFormatError for malformed XML", () => {
    expect(() => parsePubmed("<PubmedArticleSet><PubmedArticle>")).toThrow(PubmedFormatError);
  });

  it("throws PubmedFormatError for a reply that is not a PubmedArticleSet", () => {
    expect(() => parsePubmed("<html>Error</html>")).toThrow(PubmedFormatError);
    expect(() => parsePubmed("")).toThrow(PubmedFormatError);
  });

  it("returns [] for an empty PubmedArticleSet", () => {
    expect(parsePubmed("<PubmedArticleSet></PubmedArticleSet>")).toEqual([]);
  });
});

describe("SPEC-037 D1: paper details from the same record (AC1)", () => {
  const [full, collective, bare] = parsePubmed(fixture("pubmed_bib.xml"));

  it("reads authors in order as 'Last Initials', skipping authors PubMed marks invalid", () => {
    expect(full.bib?.authors).toEqual([
      { last: "Exampleton", initials: "AM" },
      { last: "Placeholder", initials: "B" },
      { last: "Sample", initials: "CJ" },
    ]);
  });

  it("keeps a collective name as one author with no initials", () => {
    expect(collective.bib?.authors).toEqual([{ last: "Invented Readmission Study Group", initials: "" }]);
  });

  it("reads volume, issue, pages and the abbreviated journal", () => {
    expect(full.bib).toMatchObject({ volume: "12", issue: "3", pages: "45-67", journalAbbrev: "J Invent Cardiol" });
  });

  it("builds pages from StartPage and EndPage, and falls back to MedlineTA for the abbreviation", () => {
    expect(collective.bib).toMatchObject({ volume: "7", issue: "", pages: "101-109", journalAbbrev: "Synth Methods Cardiol" });
  });

  it("takes the DOI from a valid ELocationID", () => {
    expect(full.bib?.doi).toBe("10.0000/synthetic.101");
  });

  it("falls back to the article's own ArticleIdList, never a reference's", () => {
    expect(collective.bib?.doi).toBe("10.0000/synthetic.102");
  });

  it("leaves every missing field empty, and ignores a DOI marked invalid", () => {
    expect(bare.bib).toEqual({ authors: [], volume: "", issue: "", pages: "", doi: "", journalAbbrev: "" });
  });

  it("marks a MeSH term major when its descriptor or a qualifier is a major topic", () => {
    expect(full.mesh).toEqual([
      { code: "D00001", name: "Patient Readmission", major: true },
      { code: "D00002", name: "Machine Learning", major: true },
      { code: "D00003", name: "Humans" },
    ]);
  });

  it("leaves non-major terms in the existing shape", () => {
    const shared = parsePubmed(fixture("pubmed_efetch.xml"));
    expect(shared[0].mesh[0]).toEqual({ code: "D00000", name: "Heart Failure" });
    expect("major" in shared[0].mesh[0]).toBe(false);
  });
});
