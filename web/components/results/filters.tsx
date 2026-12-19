"use client";

import { useId } from "react";

import { YearChart } from "@/components/results/year-chart";
import type { ArticleView } from "@/lib/graph";

export interface Filters {
  /** Ticked study types; none ticked means every type (SPEC-037 D9). */
  studyTypes: string[];
  yearFrom: string;
  yearTo: string;
  /** Off by default, so retracted papers show with their badge until the visitor hides them (D10). */
  hideRetracted: boolean;
}

export const NO_FILTERS: Filters = { studyTypes: [], yearFrom: "", yearTo: "", hideRetracted: false };

/** True while any filter is set; the sidebar then offers Clear filters (D11). */
export function filtersActive(f: Filters): boolean {
  return f.studyTypes.length > 0 || f.hideRetracted || f.yearFrom.trim() !== "" || f.yearTo.trim() !== "";
}

/** One list feeds both the cards and the table, so they always agree (AC8). */
export function applyFilters(articles: ArticleView[], f: Filters): ArticleView[] {
  const from = f.yearFrom.trim() === "" ? null : Number(f.yearFrom);
  const to = f.yearTo.trim() === "" ? null : Number(f.yearTo);
  const types = new Set(f.studyTypes);
  return articles.filter((a) => {
    if (types.size > 0 && !types.has(a.studyType.label)) return false;
    if (f.hideRetracted && a.record.retracted) return false;
    const y = a.record.year;
    if (from !== null && Number.isFinite(from) && (y === null || y < from)) return false;
    if (to !== null && Number.isFinite(to) && (y === null || y > to)) return false;
    return true;
  });
}

export function Filters({
  articles,
  value,
  onChange,
}: {
  articles: ArticleView[];
  value: Filters;
  onChange: (next: Filters) => void;
}) {
  const ids = useId();
  const counts = new Map<string, number>();
  for (const a of articles) counts.set(a.studyType.label, (counts.get(a.studyType.label) ?? 0) + 1);
  const types = [...counts.keys()].sort();
  const ticked = new Set(value.studyTypes);
  // Keeps the sorted order, so the state doesn't depend on the order of clicks.
  const toggle = (t: string) => onChange({ ...value, studyTypes: types.filter((x) => (x === t ? !ticked.has(x) : ticked.has(x))) });
  const field = "h-9 w-full min-w-0 rounded-lg border border-input bg-card px-2.5 text-sm";
  const box = "size-4 shrink-0 accent-[var(--primary)]";
  // SPEC-036 D7: a sidebar card on wide screens; SPEC-037 D8 to D11 add the chart and the narrow-down box.
  return (
    <div className="flex w-full flex-col gap-4 rounded-xl border bg-card p-4">
      <YearChart articles={articles} yearFrom={value.yearFrom} yearTo={value.yearTo} />
      <fieldset className="flex flex-col gap-3 border-t pt-4">
        <legend className="sr-only">Filters</legend>
        <div className="flex items-center justify-between gap-2">
          <h2 aria-hidden="true" className="text-[15px] font-semibold">
            Narrow down
          </h2>
          {filtersActive(value) ? (
            <button type="button" className="text-xs font-semibold text-accent-ink hover:underline" onClick={() => onChange(NO_FILTERS)}>
              Clear filters
            </button>
          ) : null}
        </div>
        <fieldset className="flex flex-col gap-1.5">
          <legend className="mb-1 text-xs text-muted-foreground">Study type</legend>
          {types.map((t, i) => (
            <div key={t} className="flex items-center gap-2 text-sm">
              <input
                id={`${ids}-t${i}`}
                type="checkbox"
                className={box}
                checked={ticked.has(t)}
                onChange={() => toggle(t)}
                aria-describedby={`${ids}-c${i}`}
                data-type={t}
              />
              <label htmlFor={`${ids}-t${i}`} className="min-w-0 flex-1 text-foreground-2">
                {t}
              </label>
              <span id={`${ids}-c${i}`} data-testid="type-count" className="font-mono text-xs text-muted-foreground">
                {counts.get(t)}
              </span>
            </div>
          ))}
        </fieldset>
        <div className="flex items-center gap-2 text-sm">
          <input
            id="f-retracted"
            type="checkbox"
            className={box}
            checked={value.hideRetracted}
            onChange={(e) => onChange({ ...value, hideRetracted: e.target.checked })}
          />
          <label htmlFor="f-retracted" className="text-foreground-2">
            Hide retracted papers
          </label>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="flex flex-col gap-1">
            <label htmlFor="f-from" className="text-xs text-muted-foreground">
              From year
            </label>
            <input
              id="f-from"
              type="number"
              inputMode="numeric"
              className={field}
              value={value.yearFrom}
              onChange={(e) => onChange({ ...value, yearFrom: e.target.value })}
            />
          </div>
          <div className="flex flex-col gap-1">
            <label htmlFor="f-to" className="text-xs text-muted-foreground">
              To year
            </label>
            <input
              id="f-to"
              type="number"
              inputMode="numeric"
              className={field}
              value={value.yearTo}
              onChange={(e) => onChange({ ...value, yearTo: e.target.value })}
            />
          </div>
        </div>
      </fieldset>
    </div>
  );
}
