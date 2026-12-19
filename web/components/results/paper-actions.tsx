"use client";

import { ArrowUpRightIcon, QuoteIcon } from "lucide-react";
import { useId, useState } from "react";

import { pubmedUrl } from "@/components/results/paper-links";
import { citeAMA, citeAPA, citeNLM } from "@/lib/cite";
import type { PubmedRecord } from "@/lib/types";

const BUTTON =
  "flex min-h-8 items-center gap-1 rounded-lg border border-input bg-card px-2.5 text-xs font-semibold text-foreground-2 hover:bg-muted";

type CopyState = "idle" | "copied" | "failed";

/** Copies text to the visitor's own clipboard and says what happened in a polite live region (SPEC-037 D7). */
function CopyButton({ text, label, className = BUTTON }: { text: string; label: string; className?: string }) {
  const [state, setState] = useState<CopyState>("idle");
  async function copy() {
    try {
      if (!navigator.clipboard?.writeText) throw new Error("no clipboard");
      await navigator.clipboard.writeText(text);
      setState("copied");
    } catch {
      setState("failed");
    }
  }
  return (
    <span className="flex items-center gap-1.5">
      <button type="button" className={className} onClick={() => void copy()}>
        {label}
      </button>
      <span role="status" aria-live="polite" className="text-xs text-muted-foreground">
        {state === "copied" ? "Copied" : state === "failed" ? "Copy failed" : ""}
      </span>
    </span>
  );
}

/** The card's actions: Cite (D6), Copy PMID (D7) and the PubMed link. Built only from the record's own fields. */
export function PaperActions({ record: r }: { record: PubmedRecord }) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const styles: [string, string][] = [
    ["AMA", citeAMA(r)],
    ["APA", citeAPA(r)],
    ["NLM", citeNLM(r)],
  ];
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className={BUTTON} aria-expanded={open} aria-controls={panelId} onClick={() => setOpen((o) => !o)}>
          <QuoteIcon aria-hidden="true" className="size-3.5" />
          Cite
        </button>
        <CopyButton text={r.pmid} label="Copy PMID" />
        <a href={pubmedUrl(r.pmid)} target="_blank" rel="noopener noreferrer" className={BUTTON}>
          PubMed {r.pmid}
          <ArrowUpRightIcon aria-hidden="true" className="size-3.5" />
        </a>
      </div>
      {open ? (
        <div id={panelId} role="region" aria-label="Cite this paper" className="flex flex-col gap-2 rounded-[10px] border bg-subtle p-3">
          {styles.map(([name, text]) => (
            <div key={name} className="flex flex-col gap-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold tracking-[0.05em] text-muted-foreground uppercase">{name}</span>
                <CopyButton text={text} label={`Copy ${name}`} className={`${BUTTON} min-h-7`} />
              </div>
              <p className="text-[13px] leading-relaxed break-words text-foreground-2">{text}</p>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}
