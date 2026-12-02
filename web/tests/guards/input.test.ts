import { describe, expect, it } from "vitest";

import { checkInput } from "../../lib/guards/input";

// Ported from PaperGraph tests/test_guards.py. All identifiers here are invented.
describe("checkInput", () => {
  it("passes a clean request", () => {
    const r = checkInput("Summarize the HbA1c values in the notes.");
    expect(r).toEqual({ ok: true, reason: null, findings: [] });
  });

  it.each([
    ["MRN 4829173 needs a summary", "4829173", "mrn"],
    ["Patient born 03/14/1968", "03/14/1968", "date"],
    ["Email me at a.b@example.com", "a.b@example.com", "email"],
    ["Call 301-555-0147", "301-555-0147", "phone"],
  ])("rejects %s without echoing the text", (text, secret, kind) => {
    const r = checkInput(text);
    expect(r.ok).toBe(false);
    expect(r.reason).toBe("phi_detected");
    expect(r.findings.map((f) => f.kind)).toContain(kind);
    expect(JSON.stringify(r)).not.toContain(secret);
  });

  it("rejects an empty or blank request", () => {
    expect(checkInput("  ").reason).toBe("empty");
    expect(checkInput("").reason).toBe("empty");
    expect(checkInput("\n\t").ok).toBe(false);
  });

  it("never puts the matched text in a finding", () => {
    expect(JSON.stringify(checkInput("MRN: 12345"))).not.toContain("12345");
    for (const f of checkInput("MRN: 12345").findings) {
      expect(Object.keys(f).sort()).toEqual(["end", "kind", "start"]);
    }
  });

  it("reports positions, sorted and de-duplicated", () => {
    const r = checkInput("SSN 123-45-6789 and DOB");
    expect(r.findings).toEqual([
      { kind: "ssn", start: 4, end: 15 },
      { kind: "date", start: 20, end: 23 },
    ]);
  });

  it.each([
    ["medical record number A-77", "mrn"],
    ["Medical Record No. 9981", "mrn"],
    ["medical record # 55", "mrn"],
    ["mrn:ABC-123", "mrn"],
    ["ssn 123-45-6789", "ssn"],
    ["(301) 555-0147", "phone"],
    ["301.555.0147", "phone"],
    ["301 555 0147", "phone"],
    ["seen 2019-01-31", "date"],
    ["seen 1/2/68", "date"],
    ["seen March 3, 2020", "date"],
    ["seen Sept. 3 2020", "date"],
    ["date of birth unknown", "date"],
    ["DOB", "date"],
  ])("detects %s as %s", (text, kind) => {
    const r = checkInput(text);
    expect(r.ok).toBe(false);
    expect(r.findings.map((f) => f.kind)).toContain(kind);
  });

  it.each([
    "How do SGLT2 inhibitors affect HbA1c in type 2 diabetes?",
    "Trials from 2019 on heart failure",
    "Outcomes at 12 months",
    "Did May show benefit?",
  ])("lets an ordinary question through: %s", (text) => {
    expect(checkInput(text).ok).toBe(true);
  });
});

// Unicode: Python's \b, \d and \w are Unicode-aware. The port mirrors that with explicit
// lookarounds and \p{Nd}, so results match the Python guard.
describe("checkInput Unicode parity with Python", () => {
  it("does not flag a date glued to a non-ASCII letter (no word boundary in Python)", () => {
    expect(checkInput("né03/14/1968").ok).toBe(true);
  });

  it("still flags a date after a non-word character", () => {
    expect(checkInput("né 03/14/1968").ok).toBe(false);
  });

  it("flags non-ASCII decimal digits like Python's \\d (Arabic-Indic SSN)", () => {
    const r = checkInput("id ٥٥٥-٤٤-٣٣٣٣");
    expect(r.ok).toBe(false);
    expect(r.findings.map((f) => f.kind)).toContain("ssn");
  });

  it("flags an email with non-ASCII letters in the local part", () => {
    expect(checkInput("write to josé@example.com").ok).toBe(false);
  });
});
