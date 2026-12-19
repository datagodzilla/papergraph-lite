import { describe, expect, it } from "vitest";

import { citeAMA, citeAPA, citeNLM, firstAuthorLine } from "@/lib/cite";
import type { PubmedRecord } from "@/lib/types";

// SPEC-037 D3 and D6 (AC5). Every name, title, journal and DOI below is invented.
function rec(extra: Partial<PubmedRecord> = {}): PubmedRecord {
  return {
    pmid: "90000101",
    title: "An invented comparison of readmission scores (synthetic).",
    titleSource: "article",
    abstract: [],
    mesh: [],
    keywords: [],
    articleTypes: [],
    journal: "Journal of Invented Cardiology",
    year: 2024,
    retracted: false,
    bib: {
      authors: [
        { last: "Exampleton", initials: "AM" },
        { last: "Placeholder", initials: "B" },
        { last: "Sample", initials: "CJ" },
      ],
      volume: "12",
      issue: "3",
      pages: "45-67",
      doi: "10.0000/synthetic.101",
      journalAbbrev: "J Invent Cardiol",
    },
    ...extra,
  };
}

const BARE = rec({
  title: "A record with no details (synthetic)",
  year: null,
  bib: { authors: [], volume: "", issue: "", pages: "", doi: "", journalAbbrev: "" },
});

const many = (n: number) => Array.from({ length: n }, (_, i) => ({ last: `Author${i + 1}`, initials: "A" }));

describe("firstAuthorLine (D3)", () => {
  it("shows the first author, then et al. when there are more", () => {
    expect(firstAuthorLine(rec())).toBe("Exampleton AM et al.");
  });
  it("shows a single author alone, and a collective name whole", () => {
    expect(firstAuthorLine(rec({ bib: { ...rec().bib!, authors: [{ last: "Invented Study Group", initials: "" }] } }))).toBe(
      "Invented Study Group",
    );
  });
  it("is empty with no authors or no details", () => {
    expect(firstAuthorLine(BARE)).toBe("");
    expect(firstAuthorLine(rec({ bib: undefined }))).toBe("");
  });
});

describe("citeNLM (D6)", () => {
  it("builds PubMed's style from every field", () => {
    expect(citeNLM(rec())).toBe(
      "Exampleton AM, Placeholder B, Sample CJ. An invented comparison of readmission scores (synthetic). J Invent Cardiol. 2024;12(3):45-67. doi: 10.0000/synthetic.101. PMID: 90000101.",
    );
  });
  it("leaves out what PubMed doesn't give, without stray punctuation", () => {
    expect(citeNLM(BARE)).toBe("A record with no details (synthetic). Journal of Invented Cardiology. PMID: 90000101.");
  });
  it("keeps a title's own question mark", () => {
    expect(citeNLM(rec({ title: "Does an invented score work?" }))).toContain(" Does an invented score work? J Invent Cardiol.");
  });
});

describe("citeAMA (D6)", () => {
  it("builds AMA style from every field", () => {
    expect(citeAMA(rec())).toBe(
      "Exampleton AM, Placeholder B, Sample CJ. An invented comparison of readmission scores (synthetic). J Invent Cardiol. 2024;12(3):45-67. doi:10.0000/synthetic.101",
    );
  });
  it("lists the first 3 authors and et al when there are more than 6", () => {
    expect(citeAMA(rec({ bib: { ...rec().bib!, authors: many(7) } }))).toMatch(/^Author1 A, Author2 A, Author3 A, et al\. An invented/);
  });
  it("lists all of 6 authors", () => {
    expect(citeAMA(rec({ bib: { ...rec().bib!, authors: many(6) } }))).toMatch(/^Author1 A, .*Author6 A\. An invented/);
  });
  it("leaves out missing parts", () => {
    expect(citeAMA(BARE)).toBe("A record with no details (synthetic). Journal of Invented Cardiology.");
  });
});

describe("citeAPA (D6)", () => {
  it("builds APA style from every field", () => {
    expect(citeAPA(rec())).toBe(
      "Exampleton, A. M., Placeholder, B., & Sample, C. J. (2024). An invented comparison of readmission scores (synthetic). Journal of Invented Cardiology, 12(3), 45–67. https://doi.org/10.0000/synthetic.101",
    );
  });
  it("joins two authors with an ampersand", () => {
    const two = rec({ bib: { ...rec().bib!, authors: rec().bib!.authors.slice(0, 2) } });
    expect(citeAPA(two)).toMatch(/^Exampleton, A\. M\., & Placeholder, B\. \(2024\)/);
  });
  it("lists 19 authors, an ellipsis and the last when there are more than 20", () => {
    const out = citeAPA(rec({ bib: { ...rec().bib!, authors: many(22) } }));
    expect(out).toMatch(/Author19, A\., \. \. \. Author22, A\. \(2024\)/);
    expect(out).not.toContain("Author20");
  });
  it("uses n.d. with no year and leaves out missing parts", () => {
    expect(citeAPA(BARE)).toBe("A record with no details (synthetic). (n.d.). Journal of Invented Cardiology.");
  });
});
