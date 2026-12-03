"use client";

import type { ArticleView } from "@/lib/graph";

export interface Filters {
  studyType: string;
  yearFrom: string;
  yearTo: string;
}

export const NO_FILTERS: Filters = { studyType: "", yearFrom: "", yearTo: "" };

/** One list feeds both the cards and the table, so they always agree (AC8). */
export function applyFilters(articles: ArticleView[], f: Filters): ArticleView[] {
  const from = f.yearFrom.trim() === "" ? null : Number(f.yearFrom);
  const to = f.yearTo.trim() === "" ? null : Number(f.yearTo);
  return articles.filter((a) => {
    if (f.studyType && a.studyType.label !== f.studyType) return false;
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
  const types = [...new Set(articles.map((a) => a.studyType.label))].sort();
  const field = "h-8 w-full min-w-0 rounded-lg border bg-background px-2 text-sm";
  return (
    <fieldset className="grid w-full grid-cols-1 gap-3 sm:grid-cols-3">
      <legend className="mb-1 text-sm font-medium">Filters</legend>
      <div className="flex flex-col gap-1">
        <label htmlFor="f-type" className="text-xs text-muted-foreground">
          Study type
        </label>
        <select
          id="f-type"
          className={field}
          value={value.studyType}
          onChange={(e) => onChange({ ...value, studyType: e.target.value })}
        >
          <option value="">All study types</option>
          {types.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
      </div>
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
    </fieldset>
  );
}
