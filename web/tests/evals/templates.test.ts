// The T-010 gold-set templates in eval/templates/ match the file formats in plan Task 11
// (M0_M1_BUILD_PLAN_12012026.md): questions, relevance ratings and metric labels.
// They hold ids, PMIDs and values only, never abstract text (SPEC-001 §6; /fix-it-prompt 2026-12-01).
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const templates = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../eval/templates");
const load = (name: string): unknown => JSON.parse(readFileSync(path.join(templates, name), "utf8"));
const keys = (o: object) => Object.keys(o).sort();
const PMID = /^\d{1,9}$/;

describe("eval/templates for T-010", () => {
  it("questions.json has ten slots Q01 to Q10, each { id, question }", () => {
    const qs = load("questions.json") as { id: string; question: string }[];
    expect(Array.isArray(qs)).toBe(true);
    expect(qs.map((q) => q.id)).toEqual(Array.from({ length: 10 }, (_, i) => `Q${String(i + 1).padStart(2, "0")}`));
    for (const q of qs) {
      expect(keys(q)).toEqual(["id", "question"]);
      expect(typeof q.question).toBe("string");
    }
  });

  it("relevance.json is a list of { questionId, pmid, rating 0 to 2 }", () => {
    const rows = load("relevance.json") as { questionId: string; pmid: string; rating: number }[];
    expect(Array.isArray(rows)).toBe(true);
    for (const r of rows) {
      expect(keys(r)).toEqual(["pmid", "questionId", "rating"]);
      expect(r.pmid).toMatch(PMID);
      expect([0, 1, 2]).toContain(r.rating);
    }
  });

  it("metric_labels.json has thirty slots of { pmid, metrics: { kind, value, unit }[] }", () => {
    const labels = load("metric_labels.json") as { pmid: string; metrics: { kind: string; value: number; unit: string | null }[] }[];
    expect(Array.isArray(labels)).toBe(true);
    expect(labels).toHaveLength(30);
    const filled = labels.map((l) => l.pmid).filter(Boolean);
    expect(new Set(filled).size, "each PMID appears once").toBe(filled.length);
    for (const l of labels) {
      expect(keys(l)).toEqual(["metrics", "pmid"]);
      if (l.pmid) expect(l.pmid).toMatch(PMID);
      expect(Array.isArray(l.metrics)).toBe(true);
      for (const m of l.metrics) {
        expect(keys(m)).toEqual(["kind", "unit", "value"]);
        expect(typeof m.kind).toBe("string");
        expect(typeof m.value).toBe("number");
        expect(m.unit === null || typeof m.unit === "string").toBe(true);
      }
    }
  });
});
