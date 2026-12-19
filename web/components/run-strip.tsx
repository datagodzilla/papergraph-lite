import { CheckIcon, XIcon } from "lucide-react";

import { cn } from "@/lib/utils";

/** Where the page's search stands. "citations": papers are shown and their citation counts are still loading. */
export type StripPhase = "idle" | "loading" | "citations" | "done" | "failed";
export type StepState = "waiting" | "running" | "done" | "failed";

const LABELS = ["Your question", "PubMed search", "Abstracts read", "Sentences matched", "Citation counts"] as const;

const STATES: Record<StripPhase, StepState[]> = {
  idle: ["waiting", "waiting", "waiting", "waiting", "waiting"],
  // The search runs as one call, so its three steps show as running together.
  loading: ["done", "running", "running", "running", "waiting"],
  citations: ["done", "done", "done", "done", "running"],
  done: ["done", "done", "done", "done", "done"],
  failed: ["done", "failed", "waiting", "waiting", "waiting"],
};

/** The strip's steps for a phase (SPEC-036 D5). Reads only the page's own search state. */
export function stripSteps(phase: StripPhase): { label: string; state: StepState }[] {
  return LABELS.map((label, i) => ({ label, state: STATES[phase][i] }));
}

/** The "How it works" strip under the search: what the page does, ticked off as the search runs. */
export function RunStrip({ phase }: { phase: StripPhase }) {
  return (
    <ol
      id="how"
      aria-label="How it works"
      className="flex w-full scroll-mt-4 flex-wrap items-center gap-x-1.5 gap-y-2 rounded-xl border bg-card px-4 py-3"
    >
      {stripSteps(phase).map((s, i) => (
        <li
          key={s.label}
          data-state={s.state}
          className={cn(
            "flex items-center gap-2 text-[13px]",
            s.state === "waiting" ? "text-muted-foreground" : "text-foreground",
          )}
        >
          <span
            aria-hidden="true"
            className={cn(
              "flex size-[22px] items-center justify-center rounded-full",
              s.state === "done" && "bg-ok-fg text-card",
              s.state === "running" && "bg-primary text-primary-foreground",
              s.state === "failed" && "bg-destructive text-card",
              s.state === "waiting" && "border-2 border-input",
            )}
          >
            {s.state === "done" ? <CheckIcon className="size-3" strokeWidth={3.5} /> : null}
            {s.state === "failed" ? <XIcon className="size-3" strokeWidth={3.5} /> : null}
            {s.state === "running" ? (
              <span className="size-2.5 animate-spin rounded-full border-2 border-current border-r-transparent motion-reduce:animate-none" />
            ) : null}
          </span>
          <span className="font-medium">{s.label}</span>
          <span className="sr-only">: {s.state}</span>
          {i < LABELS.length - 1 ? (
            <svg width="18" height="10" viewBox="0 0 18 10" aria-hidden="true" className="ml-0.5 text-input">
              <path d="M1 5 H15 M11 1 L15 5 L11 9" stroke="currentColor" strokeWidth="1.5" fill="none" />
            </svg>
          ) : null}
        </li>
      ))}
    </ol>
  );
}
