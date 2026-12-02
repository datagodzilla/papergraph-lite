import type { PubmedRecord } from "@/lib/types";

export interface StudyTypeResult {
  label: string;
  source: "article_type" | "mesh" | null;
}

/**
 * PubMed article types, checked first and in this order. The first entry the record carries wins.
 * Labels that `reference/papergraph/frontend/lib/design.ts` also has ("Review") use its wording.
 */
export const ARTICLE_TYPE_TABLE: readonly (readonly [string, string])[] = [
  ["Randomized Controlled Trial", "Randomized controlled trial"],
  ["Meta-Analysis", "Meta-analysis"],
  ["Systematic Review", "Systematic review"],
  ["Clinical Trial", "Clinical trial"],
  ["Review", "Review"],
];

/**
 * MeSH descriptor names, checked next and in this order (the specific designs first, so a paper
 * tagged both Retrospective and Case-Control is not called a cohort study).
 * Wording matches `design.ts` for "Cohort study" and "Case-control study".
 */
export const MESH_TABLE: readonly (readonly [string, string])[] = [
  ["Case-Control Studies", "Case-control study"],
  ["Cross-Sectional Studies", "Cross-sectional study"],
  ["Cohort Studies", "Cohort study"],
  ["Prospective Studies", "Cohort study"],
  ["Retrospective Studies", "Cohort study"],
];

const norm = (s: string): string => s.trim().toLowerCase();

/** Label a paper from its PubMed article types, then its MeSH terms. Nothing else is read. */
export function studyType(record: PubmedRecord): StudyTypeResult {
  const types = new Set(record.articleTypes.map(norm));
  for (const [key, label] of ARTICLE_TYPE_TABLE) {
    if (types.has(norm(key))) return { label, source: "article_type" };
  }
  const terms = new Set(record.mesh.map((m) => norm(m.name)));
  for (const [key, label] of MESH_TABLE) {
    if (terms.has(norm(key))) return { label, source: "mesh" };
  }
  return { label: "Not labelled", source: null };
}
