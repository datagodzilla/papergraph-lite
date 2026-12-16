import path from "node:path";
import { fileURLToPath } from "node:url";
import type { NextConfig } from "next";

// Pin the project root so a stray lockfile higher up (e.g. ~/package-lock.json)
// is never mistaken for the workspace root.
const root = path.dirname(fileURLToPath(import.meta.url));

// Static export for GitHub Pages. CI sets NEXT_PUBLIC_BASE_PATH=/papergraph-lite.
const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
  basePath: process.env.NEXT_PUBLIC_BASE_PATH ?? "",
  outputFileTracingRoot: root,
  // Tailwind runs through postcss.config.mjs so Turbopack and webpack share one CSS setup.
  turbopack: { root },
  // SPEC-027 D4 (M8): Next inlines a NEXT_PUBLIC_ variable only when it is set, so the MedCPT eval build's test-only
  // flag is always defined here: "" in every public build, "1" only when scripts/build-medcpt-eval.mjs sets it. The
  // guard in components/results/rank-switch.tsx then folds to a constant, and a public build drops the MedCPT worker
  // and the ONNX runtime. This passes the value through and never sets it.
  env: { NEXT_PUBLIC_TEST_MEDCPT: process.env.NEXT_PUBLIC_TEST_MEDCPT ?? "" },
};

// SPEC-031 D7 (M5 Task 6): the same always-defined rule for the metrics eval hook's flag: "" in every public build, "1"
// only when scripts/build-metrics-eval.mjs sets it, so app/page.tsx's guard folds and the hook leaves a public build.
// Added here, not in the object above, so the MedCPT env line stays exactly as its guard test pins it.
nextConfig.env = { ...nextConfig.env, NEXT_PUBLIC_TEST_METRICS_EVAL: process.env.NEXT_PUBLIC_TEST_METRICS_EVAL ?? "" };

// SPEC-034 D4 (T-068): the same rule for the five other test-build flags (the scripted model, the answer and metrics
// switches, the labelling timeout and the answer eval hook). Unset, they stayed runtime lookups, so the scripted model,
// its window hook and the flag names shipped in public builds. Defined as "" here, every guard on them folds away.
// scripts/check-no-test-hooks.mjs, run by `npm run build`, fails a build that still carries any of them.
nextConfig.env = {
  ...nextConfig.env,
  NEXT_PUBLIC_TEST_FAKE_MODEL: process.env.NEXT_PUBLIC_TEST_FAKE_MODEL ?? "",
  NEXT_PUBLIC_TEST_SHOW_ANSWER: process.env.NEXT_PUBLIC_TEST_SHOW_ANSWER ?? "",
  NEXT_PUBLIC_TEST_SHOW_METRICS: process.env.NEXT_PUBLIC_TEST_SHOW_METRICS ?? "",
  NEXT_PUBLIC_TEST_METRIC_LABEL_TIMEOUT_S: process.env.NEXT_PUBLIC_TEST_METRIC_LABEL_TIMEOUT_S ?? "",
  NEXT_PUBLIC_ANSWER_EVAL_HOOK: process.env.NEXT_PUBLIC_ANSWER_EVAL_HOOK ?? "",
};

export default nextConfig;
