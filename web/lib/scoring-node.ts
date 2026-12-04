/**
 * Node-only wiring for the scoring scripts: real files, the app's own PubMed client over the allowed
 * fetch, and a DOMParser from jsdom (parsePubmed needs one outside a browser). Not imported by the site.
 */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { JSDOM } from "jsdom";

import { allowedFetch } from "@/lib/net";
import { PubmedClient, realNow, realSleep } from "@/lib/pubmed/client";
import type { PickDeps } from "@/lib/pick-test-pmids";
import type { CliOutcome, FsLike, RunDeps } from "@/lib/scoring-run";

export const nodeFs: FsLike = {
  async readTextIfExists(p) {
    try {
      return await readFile(p, "utf8");
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code === "ENOENT") return null;
      throw e;
    }
  },
  async writeText(p, text) {
    await mkdir(path.dirname(p), { recursive: true });
    await writeFile(p, text, "utf8");
  },
};

/** Real dependencies. Requests carry tool=papergraph-lite and the 15 s limit because PubmedClient adds them. */
export function nodeDeps(): RunDeps {
  (globalThis as { DOMParser?: unknown }).DOMParser = new JSDOM("").window.DOMParser;
  return {
    fs: nodeFs,
    client: new PubmedClient({ fetch: allowedFetch, now: realNow, sleep: realSleep }),
    now: () => new Date(),
  };
}

/** Real dependencies for pick:test-pmids: the same client, typed for its one extra method. */
export function nodePickDeps(): PickDeps {
  const deps = nodeDeps();
  return { fs: deps.fs, client: deps.client as PubmedClient, now: deps.now };
}

/** Print an outcome and set the exit code (never calls process.exit, so output is flushed). */
export function finish(outcome: CliOutcome): void {
  for (const line of outcome.lines) console.log(line);
  process.exitCode = outcome.exitCode;
}
