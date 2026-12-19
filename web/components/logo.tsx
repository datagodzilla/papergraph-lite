import { cn } from "@/lib/utils";

/** The classic theme's mark (SPEC-036 D4): a dark tile with three linked dots, one in the accent. */
export function Logo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 30 30" aria-hidden="true" className={cn("size-[30px] shrink-0", className)}>
      <rect width="30" height="30" rx="8" className="fill-foreground" />
      <path d="M9 10 L15 21 L21 9 M9 10 L21 9" strokeWidth="1.4" fill="none" opacity="0.7" className="stroke-card" />
      <circle cx="9" cy="10" r="3" className="fill-card" />
      <circle cx="21" cy="9" r="2.5" className="fill-primary" />
      <circle cx="15" cy="21" r="3.5" className="fill-card" />
    </svg>
  );
}
