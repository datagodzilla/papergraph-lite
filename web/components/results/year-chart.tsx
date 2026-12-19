import type { ArticleView } from "@/lib/graph";
import { cn } from "@/lib/utils";

export interface YearCounts {
  /** Every year from the first loaded to the last, gaps counted as zero. */
  years: { year: number; count: number }[];
  noYear: number;
}

/** Counts the loaded papers by year (SPEC-037 D8). */
export function yearCounts(articles: ArticleView[]): YearCounts {
  const byYear = new Map<number, number>();
  let noYear = 0;
  for (const a of articles) {
    const y = a.record.year;
    if (y === null) noYear += 1;
    else byYear.set(y, (byYear.get(y) ?? 0) + 1);
  }
  if (byYear.size === 0) return { years: [], noYear };
  const first = Math.min(...byYear.keys());
  const last = Math.max(...byYear.keys());
  const years = Array.from({ length: last - first + 1 }, (_, i) => ({ year: first + i, count: byYear.get(first + i) ?? 0 }));
  return { years, noYear };
}

/** A From/To field as a bound, or null when it is empty or not a number (as applyFilters reads it). */
function bound(text: string): number | null {
  if (text.trim() === "") return null;
  const n = Number(text);
  return Number.isFinite(n) ? n : null;
}

const papers = (n: number) => `${n} ${n === 1 ? "paper" : "papers"}`;

/**
 * "Results by year": the loaded papers' years, with the From/To range in the accent (SPEC-037 D8). Display only:
 * clicking a bar does nothing. Screen readers get the list under it instead of the drawn bars.
 */
export function YearChart({ articles, yearFrom, yearTo }: { articles: ArticleView[]; yearFrom: string; yearTo: string }) {
  const { years, noYear } = yearCounts(articles);
  const from = bound(yearFrom);
  const to = bound(yearTo);
  const max = Math.max(1, ...years.map((y) => y.count));
  const inRange = (y: number) => (from === null || y >= from) && (to === null || y <= to);
  return (
    <section aria-label="Results by year" className="flex flex-col gap-2">
      <div className="flex flex-col">
        <h2 className="text-[15px] font-semibold">Results by year</h2>
        <p className="text-xs text-muted-foreground">Of the {papers(articles.length)} loaded</p>
      </div>
      {years.length > 0 ? (
        <>
          <div aria-hidden="true" data-testid="year-bars" className="flex h-16 items-end gap-px">
            {years.map(({ year, count }) => (
              <div
                key={year}
                data-testid="year-bar"
                data-year={year}
                data-count={count}
                data-in-range={inRange(year) ? "true" : "false"}
                title={`${year}: ${papers(count)}`}
                className={cn("min-w-[2px] flex-1 rounded-t-sm", inRange(year) ? "bg-primary" : "bg-muted-foreground/25")}
                style={{ height: count === 0 ? "0" : `${Math.max(8, Math.round((count / max) * 100))}%` }}
              />
            ))}
          </div>
          <div aria-hidden="true" className="flex justify-between font-mono text-[11px] text-muted-foreground">
            <span>{years[0].year}</span>
            {years.length > 1 ? <span>{years[years.length - 1].year}</span> : null}
          </div>
          <ul className="sr-only">
            {years
              .filter((y) => y.count > 0)
              .map((y) => (
                <li key={y.year}>{`${y.year}: ${papers(y.count)}`}</li>
              ))}
          </ul>
        </>
      ) : null}
      {noYear > 0 ? (
        <p className="text-xs text-muted-foreground">{noYear === 1 ? "1 paper has no year" : `${noYear} papers have no year`}</p>
      ) : null}
    </section>
  );
}
