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

export default nextConfig;
