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
};

export default nextConfig;
