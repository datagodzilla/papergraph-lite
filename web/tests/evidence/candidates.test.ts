import { describe, expect, it } from "vitest";
import { listCandidates } from "@/lib/evidence/candidates";
import type { EvidenceSentence } from "@/lib/evidence/sentences";

const sent = (text: string, id = "12345678:7"): EvidenceSentence => ({ id, pmid: id.split(":")[0], section: null, text });

describe("listCandidates", () => {
  it("lists a ratio with its interval", () => {
    const c = listCandidates(sent("HR 0.79 (95% CI 0.72-0.87) was seen."));
    expect(c).toHaveLength(1);
    expect(c[0].value).toBe(0.79);
    expect(c[0].interval).toEqual([0.72, 0.87]);
    expect(c[0].raw).toBe("0.79 (95% CI 0.72-0.87)");
    expect(c[0].hasDecimal).toBe(true);
  });

  it("reads thousands separators as one number", () => {
    const c = listCandidates(sent("We enrolled 89,546 adults."));
    expect(c).toHaveLength(1);
    expect(c[0].value).toBe(89546);
    expect(c[0].hasDecimal).toBe(false);
  });

  it("reads a European decimal point", () => {
    const c = listCandidates(sent("AUC 0·85 overall."));
    expect(c).toHaveLength(1);
    expect(c[0].value).toBe(0.85);
    expect(c[0].hasDecimal).toBe(true);
  });

  it("reads a duration word after a number", () => {
    expect(listCandidates(sent("median follow-up 4.2 years"))[0].duration).toBe("years");
    expect(listCandidates(sent("over 12 months"))[0].duration).toBe("months");
    expect(listCandidates(sent("after 5 days"))[0].duration).toBe("days");
    expect(listCandidates(sent("after 6 weeks"))[0].duration).toBeNull();
    expect(listCandidates(sent("a total of 30 patients"))[0].duration).toBeNull();
  });

  it("reads the duration word after an interval", () => {
    const c = listCandidates(sent("median 12.5 (10.1-14.2) months"));
    expect(c).toHaveLength(1);
    expect(c[0].interval).toEqual([10.1, 14.2]);
    expect(c[0].duration).toBe("months");
  });

  it("skips percentages, p-values, 4-digit years and citation numbers", () => {
    for (const t of ["rate 45.2%", "p = 0.03", "P<0.001", "p>0.5", "p<.05", "P = .03", "(P < .001)", "in 2019", "as shown [12]", "see [3, 4]", "see [5-7]"]) {
      expect(listCandidates(sent(t)), t).toEqual([]);
    }
  });

  it("keeps a bracketed interval after a value", () => {
    const c = listCandidates(sent("OR 1.20 [95% CI 1.01-1.42]"));
    expect(c).toHaveLength(1);
    expect(c[0].interval).toEqual([1.01, 1.42]);
  });

  it("numbers IDs in text order", () => {
    const c = listCandidates(sent("Of 120 patients, 45 died and 3.5 recovered.", "12345678:7"));
    expect(c.map((x) => x.id)).toEqual(["12345678:7#1", "12345678:7#2", "12345678:7#3"]);
    expect(c.map((x) => x.value)).toEqual([120, 45, 3.5]);
    expect(c.every((x) => x.sentenceId === "12345678:7")).toBe(true);
  });

  it("returns [] for a sentence with no numbers", () => {
    expect(listCandidates(sent("No numbers here."))).toEqual([]);
  });
  it("lists the bounds of a bare bracket pair as separate candidates (not an interval shape)", () => {
    const c = listCandidates(sent("HR 1.2 [1.01, 1.42]"));
    expect(c).toHaveLength(3);
    expect(c.every((x) => x.interval === null)).toBe(true);
  });

  it("skips the interval after a percentage", () => {
    expect(listCandidates(sent("45.2% (40.1-50.3)"))).toEqual([]);
  });

  it("keeps whole-number ranges as separate candidates", () => {
    const c = listCandidates(sent("patients aged 40-65"));
    expect(c.map((x) => x.value)).toEqual([40, 65]);
  });

  it("skips digits that are part of a name or glued to a unit", () => {
    for (const t of ["T2", "COVID-19", "IL-6", "HbA1c", "2nd", "5mg"]) {
      expect(listCandidates(sent(t)), t).toEqual([]);
    }
    const c = listCandidates(sent("In T2 diabetes, n = 89,546 and HR 0.79 for IL-6."));
    expect(c.map((x) => x.value)).toEqual([89546, 0.79]);
  });

  it("reads a leading-dot decimal that is not a p-value as a real decimal", () => {
    const c = listCandidates(sent("AUC .85 overall"));
    expect(c).toHaveLength(1);
    expect(c[0].value).toBe(0.85);
    expect(c[0].hasDecimal).toBe(true);
    expect(c[0].raw).toBe(".85");
  });
  it("gives each candidate the offset of its raw text, so a repeated number is placed correctly", () => {
    const text = "Of 45% , 5 patients, then 5 years, then 5 years (0.5-0.9) and 5.";
    const c = listCandidates(sent(text));
    expect(c.length).toBeGreaterThanOrEqual(4);
    for (const cand of c) expect(text.slice(cand.start, cand.start + cand.raw.length)).toBe(cand.raw);
    const starts = c.map((x) => x.start);
    expect(new Set(starts).size).toBe(starts.length);
    expect([...starts].sort((a, b) => a - b)).toEqual(starts);
    expect(c[0].start).toBe(text.indexOf("5 patients"));
  });
});
