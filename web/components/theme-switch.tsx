"use client";

import { MoonIcon, SunIcon } from "lucide-react";
import { useTheme } from "next-themes";

import { useMounted } from "@/hooks/use-mounted";
import { cn } from "@/lib/utils";

const CHOICES = [
  { value: "light", label: "Light", Icon: SunIcon },
  { value: "dark", label: "Dark", Icon: MoonIcon },
] as const;

/**
 * The labelled Light/Dark switch (SPEC-036 D3). It starts from the visitor's system setting; next-themes keeps a
 * choice in this browser. Neither button is marked until the page has mounted, so server and client markup agree.
 */
export function ThemeSwitch({ className }: { className?: string }) {
  const { resolvedTheme, setTheme } = useTheme();
  const mounted = useMounted();
  return (
    <div
      role="group"
      aria-label="Colour theme"
      className={cn("flex gap-0.5 rounded-full border bg-muted p-[3px]", className)}
    >
      {CHOICES.map(({ value, label, Icon }) => {
        const on = mounted && resolvedTheme === value;
        return (
          <button
            key={value}
            type="button"
            aria-pressed={on}
            onClick={() => setTheme(value)}
            className={cn(
              "flex min-h-9 items-center gap-1.5 rounded-full px-3.5 text-[13px] font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring",
              on ? "bg-card text-foreground shadow-sm dark:bg-[#353431]" : "text-muted-foreground hover:text-foreground",
            )}
          >
            <Icon aria-hidden="true" className="size-[15px]" />
            {label}
          </button>
        );
      })}
    </div>
  );
}
