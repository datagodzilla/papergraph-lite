import type { PubmedRecord } from "@/lib/types";

export interface StudyTypeResult {
  label: string;
  source: "article_type" | "mesh" | null;
}

/**
 * Article types that mark a paper as not a study (SPEC-012 D1). Checked before everything else, so no
 * later rule, MeSH included, gives a guideline or an editorial a study design. Guideline comes first.
 */
export const NON_STUDY_TABLE: readonly (readonly [string, string])[] = [
  ["Practice Guideline", "Guideline"],
  ["Guideline", "Guideline"],
  ["Consensus Development Conference", "Guideline"],
  ["Editorial", "Commentary"],
  ["Comment", "Commentary"],
  ["Letter", "Commentary"],
];

/**
 * PubMed article types, checked next and in this order. The first entry the record carries wins.
 * Labels that `reference/papergraph/frontend/lib/design.ts` also has ("Review") use its wording.
 */
export const ARTICLE_TYPE_TABLE: readonly (readonly [string, string])[] = [
  ["Randomized Controlled Trial", "Randomized controlled trial"],
  ["Meta-Analysis", "Meta-analysis"],
  ["Systematic Review", "Systematic review"],
  ["Clinical Trial", "Clinical trial"],
  ["Clinical Trial, Phase I", "Clinical trial"],
  ["Clinical Trial, Phase II", "Clinical trial"],
  ["Clinical Trial, Phase III", "Clinical trial"],
  ["Clinical Trial, Phase IV", "Clinical trial"],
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

/** Checked after the MeSH table (SPEC-012 D2): a MeSH design term is more specific, so it wins. */
export const OBSERVATIONAL_TYPE = ["Observational Study", "Observational study"] as const;

const norm = (s: string): string => s.trim().toLowerCase();

function firstMatch(have: Set<string>, table: readonly (readonly [string, string])[]): string | null {
  for (const [key, label] of table) if (have.has(norm(key))) return label;
  return null;
}

/**
 * Label a paper from its PubMed article types and MeSH terms. Nothing else is read. Order: non-study
 * types, study article types, MeSH designs, Observational Study, then "Not labelled" (SPEC-012).
 */
export function studyType(record: PubmedRecord): StudyTypeResult {
  const types = new Set(record.articleTypes.map(norm));
  const byType = firstMatch(types, NON_STUDY_TABLE) ?? firstMatch(types, ARTICLE_TYPE_TABLE);
  if (byType) return { label: byType, source: "article_type" };
  const byMesh = firstMatch(new Set(record.mesh.map((m) => norm(m.name))), MESH_TABLE);
  if (byMesh) return { label: byMesh, source: "mesh" };
  if (types.has(norm(OBSERVATIONAL_TYPE[0]))) return { label: OBSERVATIONAL_TYPE[1], source: "article_type" };
  return { label: "Not labelled", source: null };
}
