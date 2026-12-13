"use client";

import * as React from "react";

import { Button } from "@/components/ui/button";

/** SPEC-030 D5: one page of a list. The page is clamped to 1…pages; `from` and `to` are 1-based, and an empty list is page 1 of 1. */
export function pageSlice<T>(items: T[], page: number, size: number): { items: T[]; page: number; pages: number; from: number; to: number } {
  const pages = Math.max(1, Math.ceil(items.length / size));
  const at = Math.min(Math.max(1, Math.floor(page) || 1), pages);
  const start = (at - 1) * size;
  const slice = items.slice(start, start + size);
  return { items: slice, page: at, pages, from: slice.length === 0 ? 0 : start + 1, to: start + slice.length };
}

/** SPEC-030 D5: "Showing 1–10 of 64", Previous, "Page 1 of 7", Next. Renders nothing for a single page. */
export function Pager({
  page,
  pages,
  from,
  to,
  total,
  onPage,
  label,
  navRef,
}: {
  page: number;
  pages: number;
  from: number;
  to: number;
  total: number;
  onPage: (page: number) => void;
  label: string;
  /** The `<nav>` itself, so the screen can scroll it into view and focus it. Only this pager takes focus
   * (`tabIndex={-1}`), so a click on another pager's text focuses nothing. Its ring keys on `data-moved`, which the
   * screen sets when it moves focus here and clears on blur: focus moved by script after a mouse click doesn't match
   * :focus-visible, and :focus would also ring on a plain click of the pager's text. */
  navRef?: React.Ref<HTMLElement>;
}) {
  if (pages <= 1) return null;
  return (
    <nav
      ref={navRef}
      {...(navRef ? { tabIndex: -1 } : {})}
      aria-label={label}
      className="flex flex-wrap items-center gap-3 rounded-lg text-sm outline-none data-moved:ring-3 data-moved:ring-ring/50"
    >
      <span>
        Showing {from}–{to} of {total}
      </span>
      <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => onPage(page - 1)}>
        <span aria-hidden="true">‹</span> Previous
      </Button>
      <span>
        Page {page} of {pages}
      </span>
      <Button variant="outline" size="sm" disabled={page >= pages} onClick={() => onPage(page + 1)}>
        Next <span aria-hidden="true">›</span>
      </Button>
    </nav>
  );
}
