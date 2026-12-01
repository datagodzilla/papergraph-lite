import { cn } from "@/lib/utils";

/** Three linked nodes: paper, concept, paper. Inherits `currentColor`. */
export function Logo({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={cn("text-primary", className)}
    >
      <rect x="2.5" y="3" width="7" height="9" rx="1.5" />
      <rect x="14.5" y="12" width="7" height="9" rx="1.5" />
      <circle cx="12" cy="7.5" r="2.2" fill="currentColor" stroke="none" />
      <path d="M9.5 7.5h.3M14.2 7.5c2.5 0 3.3 2 3.3 4.5" />
      <path d="M6 12v4.5c0 1.6 1.2 2.5 2.8 2.5h5.7" />
    </svg>
  );
}
