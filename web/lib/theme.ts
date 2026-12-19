/** The four quiet tints study-type badges use (SPEC-036 D1). Their colours live in `app/globals.css`. */
export const STUDY_TINTS = ["rose", "jade", "ember", "graphite"] as const;
export type StudyTint = (typeof STUDY_TINTS)[number];

const BY_LABEL: Record<string, StudyTint> = {
  "Systematic review": "rose",
  "Meta-analysis": "rose",
  "Cohort study": "jade",
  "Case-control study": "jade",
  "Randomized controlled trial": "ember",
};

/** The tint for a study-type label from `lib/evidence/study-type.ts`; anything not named is graphite. */
export function studyTint(label: string): StudyTint {
  return BY_LABEL[label] ?? "graphite";
}

/** Full class names, written out so Tailwind finds them in the source. */
export const TINT_CLASS: Record<StudyTint, string> = {
  rose: "bg-tint-rose-bg text-tint-rose-fg",
  jade: "bg-tint-jade-bg text-tint-jade-fg",
  ember: "bg-tint-ember-bg text-tint-ember-fg",
  graphite: "bg-tint-graphite-bg text-tint-graphite-fg",
};
