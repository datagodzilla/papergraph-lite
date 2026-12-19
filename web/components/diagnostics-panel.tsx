"use client";

import * as React from "react";

import { Button } from "@/components/ui/button";
import { clear, exportJson, type RunLog } from "@/lib/diagnostics";

/**
 * Lists the last 50 runs kept in this browser (R22). `version` changes when a run is saved, so the list
 * reloads. Storage trouble shows an empty list; it never throws.
 */
export function DiagnosticsPanel({ version }: { version: number }) {
  // Storage is read on every render (the parent re-renders when a run is saved). The server snapshot is
  // empty, so the first client render matches the static page.
  const [cleared, setCleared] = React.useState(0);
  void version;
  void cleared;
  const json = React.useSyncExternalStore(
    () => () => undefined,
    () => exportJson(),
    () => "[]",
  );
  const runs = JSON.parse(json) as RunLog[];

  function download() {
    try {
      const url = URL.createObjectURL(new Blob([exportJson()], { type: "application/json" }));
      const a = document.createElement("a");
      a.href = url;
      a.download = "papergraph-lite-diagnostics.json";
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      /* the browser refused the download: nothing else to do */
    }
  }

  return (
    <details className="w-full rounded-xl border bg-card p-3.5 text-sm" data-testid="diagnostics">
      <summary className="cursor-pointer font-medium">Diagnostics (kept in this browser only)</summary>
      <div className="mt-3 flex flex-col gap-3">
        <p className="text-xs text-muted-foreground">
          Step times and result counts for your last 50 searches. Your questions, queries and the papers&apos; text
          are never saved here.
        </p>
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" onClick={download}>
            Download
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              clear();
              setCleared((n) => n + 1);
            }}
          >
            Clear
          </Button>
        </div>
        {runs.length === 0 ? (
          <p className="text-xs" data-testid="diagnostics-empty">
            No runs saved yet.
          </p>
        ) : (
          <ol className="flex flex-col gap-1 text-xs" data-testid="diagnostics-runs">
            {[...runs].reverse().map((r, i) => (
              <li key={`${r.at}-${i}`} data-testid="diagnostics-run" className="break-words">
                {r.at} · {r.resultCount} papers ·{" "}
                {r.steps.map((s) => `${s.name} ${s.ms} ms (${s.code})`).join(", ")}
              </li>
            ))}
          </ol>
        )}
      </div>
    </details>
  );
}
