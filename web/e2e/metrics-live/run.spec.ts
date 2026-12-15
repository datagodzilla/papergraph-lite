import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { chromium, expect, test } from "@playwright/test";
import { METRIC_LABEL_TIMEOUT_S } from "../../lib/config";
import { withDeadline } from "../model-trial/record";
import { LABEL_FILES, chooseSet } from "./set";
import { originsOffList, outsideOrigins } from "../medcpt-live/record";

// M5 Task 6 (SPEC-031 D7, AC8, AC9). Runs only through playwright.metrics-live.config.ts, which serves the metrics eval
// build (the real WebLLM model, the eval hook on window) with its content security policy. The model runs on WebGPU, so
// Chrome opens headed in a persistent profile of its own (METRICS_PROFILE_DIR; METRICS_COLD=1 deletes it first).
//   1. METRICS_SET names the labelled set; the spec reads that set's PMIDs from its labels file.
//   2. The page's hook fetches each abstract, labels every sentence with the model and returns what it found.
//   3. The spec writes eval/results/metrics-found-<set>-<stamp>.json (PMIDs, kinds, values, units, model id, adapter,
//      hashes, timings, statuses, drop counts, origins: never a sentence, title or abstract), then asserts that every
//      origin the page used is on the allowlist (AC9).
// `npm run score:metrics -- --found <that file> --labels <the set's labels file>` then scores it with the unchanged rules.

const REPO_ROOT = path.resolve(__dirname, "..", "..", "..");
const RESULTS_DIR = path.join(REPO_ROOT, "eval", "results");
const SITE = process.env.METRICS_SITE ?? "";
const SITE_ORIGIN = SITE ? new URL(SITE).origin : "";
const PROFILE_PREFIX = "papergraph-metrics-profile";
const PROFILE_DIR = process.env.METRICS_PROFILE_DIR ?? path.join(os.tmpdir(), PROFILE_PREFIX);
const COLD = process.env.METRICS_COLD === "1";
/** The first labelling call downloads the model with a cold cache. */
const FIRST_LOAD_MS = 20 * 60_000;
/** The hook's own ceiling per paper (T6-R4, 120 s while METRIC_LABEL_TIMEOUT_S is null) plus slack for queueing. */
const PER_PAPER_MS = ((METRIC_LABEL_TIMEOUT_S ?? 120) + 30) * 1000;

test.describe("live metric run on the browser model @live", () => {
  test.skip(process.env.METRICS_LIVE !== "1", "run with -c playwright.metrics-live.config.ts");

  test("labels a set's abstracts with the real model and saves a found file", async () => {
    // Before any page loads, and before the labels file is opened (test4 is not read unless the gate run is on).
    const set = chooseSet(process.env);
    const labelsRaw = JSON.parse(await readFile(path.join(REPO_ROOT, "eval", LABEL_FILES[set]), "utf8")) as { pmid?: unknown }[];
    const pmids = labelsRaw.map((l) => (typeof l.pmid === "string" ? l.pmid.trim() : "")).filter((p) => p !== "");
    expect(pmids.length, `${LABEL_FILES[set]} has no PMIDs`).toBeGreaterThan(0);
    expect(path.basename(path.resolve(PROFILE_DIR)).startsWith(PROFILE_PREFIX), `the profile folder's name must start with ${PROFILE_PREFIX}`).toBe(true);

    const startedAt = new Date().toISOString();
    const stamp = startedAt.replace(/\.\d+Z$/, "Z").replace(/:/g, "-");
    const file = path.join(RESULTS_DIR, `metrics-found-${set}-${stamp}.json`);
    if (COLD) await rm(PROFILE_DIR, { recursive: true, force: true });
    const context = await chromium.launchPersistentContext(PROFILE_DIR, { channel: "chrome", headless: false });
    const urls: string[] = [];
    context.on("request", (r) => urls.push(r.url()));
    try {
      const page = await context.newPage();
      await page.goto(SITE);
      await page.waitForFunction(() => "__papergraphMetricsEval" in window, undefined, { timeout: 30_000 }).catch(() => {
        throw new Error("no metrics eval hook on the page: the served site is not the metrics eval build");
      });
      const result = await withDeadline(
        page.evaluate(async (ids: string[]) => {
          const hook = (window as unknown as Record<string, { run: (p: string[]) => Promise<unknown> } | undefined>).__papergraphMetricsEval;
          if (!hook) throw new Error("no metrics eval hook on the page");
          return hook.run(ids);
        }, pmids),
        FIRST_LOAD_MS + pmids.length * PER_PAPER_MS,
        "TimeoutError",
      );
      const origins = outsideOrigins(urls, SITE_ORIGIN);
      await mkdir(RESULTS_DIR, { recursive: true });
      // The hook's result is copied to the file as is: it holds ids, values and numbers only. The set name and the labels
      // file's name say which labels it is for; the origins are the hosts the page used besides its own.
      await writeFile(file, JSON.stringify({ set, labelsFile: LABEL_FILES[set], startedAt, finishedAt: new Date().toISOString(), cold: COLD, origins, ...(result as object) }, null, 2) + "\n");
      console.log(`[metrics] found file: ${file}`);
      // AC9: every origin the page used is on the content security policy's list.
      expect(originsOffList(origins), "the page used origins that are not on the allowlist").toEqual([]);
    } finally {
      await context.close().catch(() => {});
    }
  });
});
