import { describe, expect, it } from "vitest";
import { FEATURE_NAMES, KINDS, paperFeatures } from "@/lib/evidence/metric-features";
import type { EvidenceSentence } from "@/lib/evidence/sentences";

const sent = (text: string, id = "12345678:1"): EvidenceSentence => ({ id, pmid: id.split(":")[0], section: null, text });
const feats = (text: string) => paperFeatures([sent(text)]).map((f) => f.features);
const first = (text: string) => feats(text)[0];

describe("paperFeatures", () => {
  it("exposes the kinds and a sorted vocabulary without duplicates", () => {
    expect(KINDS).toEqual(["auc", "or", "hr", "rr", "n", "follow_up"]);
    expect([...FEATURE_NAMES]).toEqual([...FEATURE_NAMES].sort());
    expect(new Set(FEATURE_NAMES).size).toBe(FEATURE_NAMES.length);
    expect(FEATURE_NAMES).toContain("cue:hr:d0-1");
    expect(FEATURE_NAMES).toContain("pattern:follow_up");
    expect(FEATURE_NAMES).toContain("shape:dp3+");
    expect(FEATURE_NAMES).toHaveLength(24 + 4 + 10 + 6);
  });

  it("cue words by kind and distance", () => {
    expect(first("HR 0.79")).toContain("cue:hr:d0-1");
    expect(first("the hazard ratio for cardiovascular death in the treated group was 0.79")).toContain("cue:hr:d5-10");
    expect(first("the hazard ratio for death was 0.79")).toContain("cue:hr:d2-4");
    expect(first("the hazard ratio for death among the very many elderly treated people recorded here was 0.79")).toContain("cue:hr:d11+");
    expect(first("OR 1.2").some((f) => f.startsWith("cue:hr:"))).toBe(false);
    expect(first("OR 1.2")).toContain("cue:or:d0-1");
    expect(first("The AUC was 0.85")).toContain("cue:auc:d0-1");
  });

  it("short abbreviations match in their written case only", () => {
    expect(first("either or 1.2").some((f) => f.startsWith("cue:or:"))).toBe(false);
    expect(first("aHR 0.8")).toContain("cue:hr:d0-1");
    expect(first("hr 0.8").some((f) => f.startsWith("cue:hr:"))).toBe(false);
  });

  it("uses only cues before the number and the nearest cue per kind", () => {
    expect(first("1.2 HR").some((f) => f.startsWith("cue:hr:"))).toBe(false);
    const f = first("HR was reported in the main analysis and HR 0.79");
    expect(f.filter((x) => x.startsWith("cue:hr:"))).toEqual(["cue:hr:d0-1"]);
  });

  it("population words", () => {
    const f = first("89,546 adults were enrolled");
    expect(f).toContain("after:population");
    expect(f.some((x) => x.startsWith("cue:n:"))).toBe(false);
    expect(first("We enrolled 120 patients")).toContain("cue:n:d0-1");
    expect(first("The cohort had 120 people")).toContain("cue:n:d0-1");
    expect(first("12 deaths").includes("after:population")).toBe(false);
  });

  it("word after the number", () => {
    expect(first("12 deaths")).toContain("after:outcome");
    expect(first("4.2 years")).toContain("after:duration");
    expect(first("5 per 1000")).toContain("after:per");
    expect(first("12 deaths").includes("after:duration")).toBe(false);
    expect(first("Total 12.").some((x) => x.startsWith("after:"))).toBe(false);
  });

  it("shape", () => {
    const a = first("0.85");
    expect(a).toEqual(expect.arrayContaining(["shape:decimal", "shape:dp2", "shape:lt1"]));
    const b = first("89,546");
    expect(b).toEqual(expect.arrayContaining(["shape:grouped", "shape:ge1000"]));
    expect(b).not.toContain("shape:decimal");
    expect(first("0.79 (95% CI 0.72-0.87)")).toContain("shape:interval");
    expect(first("0.85")).not.toContain("shape:interval");
    expect(first("527 226 people")).toEqual(expect.arrayContaining(["shape:grouped", "shape:ge1000"]));
    expect(first("12")).toEqual(expect.arrayContaining(["shape:10to1000"]));
    expect(first("5")).toEqual(expect.arrayContaining(["shape:1to10"]));
    expect(first("1.5")).toEqual(expect.arrayContaining(["shape:dp1", "shape:1to10"]));
    expect(first("0.125")).toContain("shape:dp3+");
    expect(first("12")).not.toContain("shape:grouped");
  });

  it("pattern hit", () => {
    const out = paperFeatures([sent("The HR was 0.79 (95% CI 0.72-0.87) in 120 patients.")]);
    expect(out).toHaveLength(2);
    expect(out[0].features).toContain("pattern:hr");
    expect(out[1].features.some((x) => x.startsWith("pattern:"))).toBe(false);
  });

  it("pattern matches the same sentence only", () => {
    const out = paperFeatures([sent("The HR was 0.79 (95% CI 0.72-0.87).", "1:1"), sent("Another value was 0.79 here.", "1:2")]);
    expect(out[0].features).toContain("pattern:hr");
    expect(out[1].features.some((x) => x.startsWith("pattern:"))).toBe(false);
  });

  it("returns candidates in sentence order then text order", () => {
    const out = paperFeatures([sent("We saw 3 and 4.", "1:1"), sent("Then 5.", "1:2")]);
    expect(out.map((f) => f.candidate.id)).toEqual(["1:1#1", "1:1#2", "1:2#1"]);
  });

  it("vocabulary and determinism", () => {
    const sentences = [
      sent("The adjusted HR was 0.79 (95% CI 0.72-0.87) in 89,546 adults over 4.2 years with 12 deaths, 5 per 1000.", "1:1"),
      sent("AUC 0.85 and OR 1.2; median follow-up 4.2 years in 527 226 participants.", "1:2"),
    ];
    const a = paperFeatures(sentences);
    const b = paperFeatures(sentences);
    expect(a).toEqual(b);
    const vocab = new Set(FEATURE_NAMES);
    for (const f of a) {
      expect(f.features).toEqual([...f.features].sort());
      for (const n of f.features) expect(vocab.has(n), n).toBe(true);
    }
  });
});
