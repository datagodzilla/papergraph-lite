"use client";

// SPEC-031 D7 (M5 Task 6, T6-R8): always mounted by app/page.tsx, and does nothing in a public build. In the metrics eval
// build it loads the eval hook module and registers the window hook. The import sits directly inside the literal
// `process.env.NEXT_PUBLIC_TEST_METRICS_EVAL === "1"`, which next.config.ts always defines ("" unless
// scripts/build-metrics-eval.mjs sets "1"), so the bundler folds it to false and drops the hook module from every other
// build, the same way loadMedcptForBuild does for MedCPT. Keep the literal here, and import nothing from the hook module
// statically (tests/evals/metrics-eval-build-guard.test.ts trips otherwise).
import * as React from "react";

/** Renders nothing. */
export function MetricsEvalLoader(): null {
  React.useEffect(() => {
    let live = true;
    let cleanup: (() => void) | null = null;
    if (process.env.NEXT_PUBLIC_TEST_METRICS_EVAL === "1") {
      void import("@/components/results/metrics-eval-hook").then((m) => {
        if (live) cleanup = m.registerMetricsEvalHook(window as unknown as Record<string, unknown>);
      });
    }
    return () => {
      live = false;
      cleanup?.();
    };
  }, []);
  return null;
}
