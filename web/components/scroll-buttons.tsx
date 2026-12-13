"use client";

import * as React from "react";

/** SPEC-030 D6: "Back to top" shows past 60% of a window height scrolled. */
const TOP_AFTER = 0.6;

const BUTTON =
  "flex size-10 items-center justify-center rounded-full border border-border bg-background text-foreground shadow-md outline-none transition-colors hover:bg-muted focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50";

/**
 * SPEC-030 D6: two floating buttons on the right edge, centred vertically. A hidden button is not rendered, so it
 * can't take focus. Smooth scrolling, except a jump when the visitor prefers reduced motion.
 */
export function ScrollButtons() {
  const [show, setShow] = React.useState({ top: false, bottom: false });

  React.useEffect(() => {
    const update = () => {
      const h = window.innerHeight;
      const y = window.scrollY;
      const total = document.documentElement.scrollHeight;
      const next = { top: y > TOP_AFTER * h, bottom: y + h < total - h };
      setShow((s) => (s.top === next.top && s.bottom === next.bottom ? s : next));
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update, { passive: true });
    // The page can grow or shrink with no scroll or resize (results load, a page change, an answer opens).
    const observer = typeof ResizeObserver === "function" ? new ResizeObserver(update) : null;
    observer?.observe(document.body); // html is h-full in layout.tsx, so body is the box that grows with content
    observer?.observe(document.documentElement);
    return () => {
      observer?.disconnect();
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  const behavior = (): ScrollBehavior =>
    typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches
      ? "auto"
      : "smooth";

  return (
    <div className="fixed right-4 top-1/2 z-40 flex -translate-y-1/2 flex-col gap-2">
      {show.top ? (
        <button type="button" aria-label="Back to top" className={BUTTON} onClick={() => window.scrollTo({ top: 0, behavior: behavior() })}>
          <span aria-hidden="true">↑</span>
        </button>
      ) : null}
      {show.bottom ? (
        <button
          type="button"
          aria-label="Go to bottom"
          className={BUTTON}
          onClick={() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: behavior() })}
        >
          <span aria-hidden="true">↓</span>
        </button>
      ) : null}
    </div>
  );
}
