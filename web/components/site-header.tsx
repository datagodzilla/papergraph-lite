import Link from "next/link";

import { Logo } from "@/components/logo";
import { ThemeSwitch } from "@/components/theme-switch";

const NAV = "rounded-lg px-3 py-2.5 text-sm text-foreground-2 hover:bg-muted hover:text-foreground";

/** The header (SPEC-036 D4): mark, the page's h1, a tagline chip, three links and the Light/Dark switch. */
export function SiteHeader() {
  return (
    <header className="border-b bg-card">
      <div className="mx-auto flex w-full max-w-[1360px] flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
        <div className="flex min-w-0 flex-wrap items-center gap-2.5">
          <Logo />
          <h1 className="text-lg font-semibold">PaperGraph Lite</h1>
          <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs text-muted-foreground">
            PubMed evidence, read in your browser
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <nav aria-label="Site" className="flex flex-wrap gap-1">
            <a href="#how" className={NAV}>
              How it works
            </a>
            <a href="#privacy" className={NAV}>
              Privacy
            </a>
            <Link href="/admin/" className={NAV}>
              Eval scores
            </Link>
          </nav>
          <ThemeSwitch />
        </div>
      </div>
    </header>
  );
}
