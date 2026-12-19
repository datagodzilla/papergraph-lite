import * as React from "react";

import { findSpans } from "@/lib/evidence/highlight";
import { cn } from "@/lib/utils";

/**
 * Article text with the matched terms in <mark>. The text is always React text, so markup inside an
 * abstract is shown as characters and never becomes an element.
 */
export function HighlightedText({
  text,
  terms,
  className,
}: {
  text: string;
  terms: string[];
  className?: string;
}) {
  const spans = findSpans(text, terms);
  const nodes: React.ReactNode[] = [];
  let at = 0;
  spans.forEach((span, i) => {
    if (span.start > at) nodes.push(text.slice(at, span.start));
    nodes.push(
      <mark key={i} className="rounded-sm bg-highlight px-0.5 font-semibold text-foreground">
        {text.slice(span.start, span.end)}
      </mark>,
    );
    at = span.end;
  });
  if (at < text.length) nodes.push(text.slice(at));
  return <span className={cn(className)}>{nodes}</span>;
}
