import { describe, expect, it } from "vitest";

import { checkOutput } from "../../lib/guards/output";

// Ported from PaperGraph tests/test_guards.py (check_output). All identifiers here are invented.
describe("checkOutput", () => {
  it("passes a plain finding", () => {
    expect(checkOutput("The cohort study reported a lower rate of readmission.")).toEqual({ ok: true, reasons: [] });
  });

  it.each([
    ["MRN 4829173 was listed", "4829173", "phi:mrn"],
    ["The ID was 123-45-6789", "123-45-6789", "phi:ssn"],
    ["Write to a.b@example.com", "a.b@example.com", "phi:email"],
    ["Call 301-555-0147", "301-555-0147", "phi:phone"],
    ["Born 03/14/1968", "03/14/1968", "phi:date"],
  ])("flags %s as %s without echoing the text", (text, secret, reason) => {
    const r = checkOutput(text);
    expect(r.ok).toBe(false);
    expect(r.reasons).toContain(reason);
    expect(JSON.stringify(r)).not.toContain(secret);
  });

  it.each([
    ["You should take it daily.", "advice:you_should"],
    ["Consider starting the drug.", "advice:consider"],
    ["We recommend the drug.", "advice:recommend"],
    ["Patients should start the drug.", "advice:should_start"],
  ])("flags advice wording: %s", (text, reason) => {
    const r = checkOutput(text);
    expect(r.ok).toBe(false);
    expect(r.reasons).toContain(reason);
  });

  it("lists each reason once, sorted", () => {
    const r = checkOutput("We recommend it. We recommend more. MRN 123456");
    expect(r.reasons).toEqual(["advice:recommend", "phi:mrn"]);
  });
});
