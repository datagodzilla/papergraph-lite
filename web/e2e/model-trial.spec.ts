import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import os from "node:os";
import path from "node:path";
import { chromium, expect, test, type BrowserContext, type Request } from "@playwright/test";
import trial from "../tests/fixtures/answer_trial.json";
import { buildModelRecord, buildResults, errorCode, mergeRecords, modelsFrom, originOf, sumBytes, unknownIds, withDeadline, type TrialFailure, type TrialOutcome } from "./model-trial/record";

// T-020 model trial. Not part of the normal suite: skipped unless MODEL_TRIAL=1. Run with its own config so the
// shared config's static servers and its two projects are not used:
//   cd web && MODEL_TRIAL=1 MODEL_TRIAL_IDS=<id>,<id> npx playwright test -c playwright.model-trial.config.ts e2e/model-trial.spec.ts
// One test per model id, so each model has its own timeout and its own pass or fail, and the results file is
// rewritten after every model, so finished results survive a later crash or timeout.
// The app's pages carry a content security policy that blocks the model hosts, so the trial runs on a harness page
// (e2e/model-trial/) bundled here with vite and served by a tiny local server that sends no policy.

// Per model: a cold download of several GB, the load, and up to 12 generations (6 questions, 2 attempts each). Matches the config.
const PER_MODEL_TIMEOUT_MS = 45 * 60_000;
// The model's own deadline, 5 minutes under the test timeout, so the record is written and the profile removed
// before Playwright abandons the test body.
// Loading the harness page and finding its function takes seconds; a hang here is recorded as TimeoutError.
const HARNESS_WAIT_MS = 60_000;
const PER_MODEL_DEADLINE_MS = PER_MODEL_TIMEOUT_MS - 5 * 60_000;
const WEB_ROOT = path.resolve(__dirname, "..");
const HARNESS = path.join(__dirname, "model-trial");
const RESULTS_DIR = path.resolve(WEB_ROOT, "..", "eval", "results");

const TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json",
  ".wasm": "application/wasm",
};

/** Serve a directory with no Content-Security-Policy header. */
function serve(dir: string): Promise<Server> {
  const server = createServer(async (req, res) => {
    const rel = decodeURIComponent((req.url ?? "/").split("?")[0]);
    const file = path.join(dir, rel === "/" ? "index.html" : rel);
    if (!file.startsWith(dir)) {
      res.writeHead(403).end();
      return;
    }
    try {
      const body = await readFile(file);
      res.writeHead(200, { "content-type": TYPES[path.extname(file)] ?? "application/octet-stream" }).end(body);
    } catch {
      res.writeHead(404).end();
    }
  });
  return new Promise((resolve) => server.listen(0, "127.0.0.1", () => resolve(server)));
}

const enabled = process.env.MODEL_TRIAL === "1";
const ids = (process.env.MODEL_TRIAL_IDS ?? "")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

let tmp = "";
let server: Server;
let localOrigin = "";
let resultsFile = "";
// Set once in the main process by the config; a worker restarted after a failed test inherits it, so every
// model of one run lands in the same file.
const startedAt = process.env.MODEL_TRIAL_STARTED ?? new Date().toISOString();
let webLlmVersion = "";

/** Add this model's record to the run's file, replacing an earlier record of the same model. */
async function writeResults(record: Record<string, unknown>): Promise<void> {
  let existing: Record<string, unknown>[] = [];
  try {
    existing = modelsFrom(JSON.parse(await readFile(resultsFile, "utf8")));
  } catch {
    // no file yet
  }
  const result = buildResults(startedAt, webLlmVersion, trial.questions.length, mergeRecords(existing, record));
  await mkdir(RESULTS_DIR, { recursive: true });
  await writeFile(resultsFile, JSON.stringify(result, null, 2) + "\n");
}

/** One download size per finished request: the body size Playwright measured, else the content-length header. */
async function sizeOf(r: Request): Promise<number> {
  try {
    const body = (await r.sizes()).responseBodySize;
    if (body > 0) return body;
    const len = await (await r.response())?.headerValue("content-length");
    return len ? Number(len) : 0;
  } catch {
    return 0;
  }
}

test.describe("model trial @live_llm", () => {
  test.skip(!enabled, "set MODEL_TRIAL=1 to run the model trial");
  test.describe.configure({ mode: "default", timeout: PER_MODEL_TIMEOUT_MS });

  test.beforeAll(async () => {
    if (ids.length === 0) {
      throw new Error("MODEL_TRIAL=1 needs MODEL_TRIAL_IDS, a comma-separated list of model_id values (up to four).");
    }
    // Fail fast, before any download: every id must be in the installed package's list.
    const { prebuiltAppConfig } = await import("@mlc-ai/web-llm");
    const bad = unknownIds(ids, prebuiltAppConfig.model_list.map((m) => m.model_id));
    if (bad.length > 0) throw new Error(`MODEL_TRIAL_IDS has ids not in prebuiltAppConfig.model_list: ${bad.join(", ")}`);

    webLlmVersion = JSON.parse(await readFile(path.join(WEB_ROOT, "node_modules/@mlc-ai/web-llm/package.json"), "utf8")).version;
    tmp = await mkdtemp(path.join(os.tmpdir(), "model-trial-"));
    const { build } = await import("vite");
    await build({
      root: HARNESS,
      base: "./",
      logLevel: "warn",
      resolve: { alias: { "@": WEB_ROOT } },
      build: { outDir: tmp, emptyOutDir: true, target: "esnext", minify: false },
    });
    server = await serve(tmp);
    localOrigin = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
    // Same style as score-metrics-2026-12-08T13-57-00Z.json: ISO time with dashes, then Z.
    resultsFile = path.join(RESULTS_DIR, `model-trial-${startedAt.replace(/\.\d+Z$/, "Z").replace(/:/g, "-")}.json`);
  });

  test.afterAll(async () => {
    server?.close();
    if (tmp) await rm(tmp, { recursive: true, force: true });
  });

  if (ids.length === 0) {
    // beforeAll throws the clear message for this one; without a test the run would just say "No tests found".
    test("needs MODEL_TRIAL_IDS", () => {});
  }

  for (const modelId of ids) {
    test(`${modelId} loads and answers the synthetic questions`, async () => {
      // A fresh on-disk profile per model: persistent, so Chrome can store multi-GB weights, and cold, so load
      // seconds include the download. Removed afterwards.
      let profile: string | undefined;
      let context: BrowserContext | undefined;
      const seen = new Set<string>();
      const pending: Promise<number>[] = [];
      let outcome: TrialOutcome | TrialFailure;
      try {
        profile = await mkdtemp(path.join(os.tmpdir(), "model-trial-profile-"));
        context = await chromium.launchPersistentContext(profile, { channel: "chrome", headless: false });
        // Context level, so worker and service-worker traffic is counted too.
        context.on("request", (r) => seen.add(originOf(r.url())));
        context.on("requestfinished", (r) => pending.push(sizeOf(r)));
        const page = await context.newPage();
        // MODEL_TRIAL_DEBUG=1: the harness logs outcomes and raw replies (synthetic) to its console; show them here only.
        if (process.env.MODEL_TRIAL_DEBUG === "1") page.on("console", (m) => console.log(m.text()));
        await page.goto(`${localOrigin}/index.html`, { timeout: HARNESS_WAIT_MS });
        await page.waitForFunction(() => typeof (window as unknown as { runModelTrial?: unknown }).runModelTrial === "function", undefined, {
          timeout: HARNESS_WAIT_MS,
        });
        // Raced against a deadline under the test timeout: at the test timeout Playwright abandons this body, and
        // neither the record nor the cleanup would run. The deadline rejects as TrialTimeout and lands in the catch.
        outcome = (await withDeadline(
          page.evaluate(
            ({ id, debug }) =>
              (window as unknown as { runModelTrial: (m: string, d: boolean) => Promise<unknown> }).runModelTrial(id, debug),
            { id: modelId, debug: process.env.MODEL_TRIAL_DEBUG === "1" },
          ),
          PER_MODEL_DEADLINE_MS,
          "TrialTimeout",
        )) as TrialOutcome | TrialFailure;
      } catch (err) {
        outcome = { model_id: modelId, error: errorCode(err) }; // a fixed word, never the message
      } finally {
        await context?.close().catch(() => {});
        // Cleanup must never stop the record being written: Chrome may still hold files in the profile.
        if (profile) await rm(profile, { recursive: true, force: true, maxRetries: 3 }).catch(() => {});
      }
      const bytes = sumBytes(await Promise.all(pending));
      await writeResults(buildModelRecord(outcome, [...seen], bytes, localOrigin)); // after each model
      expect("error" in outcome ? outcome.error : null, "model failed; see the results file").toBeNull();
    });
  }
});
