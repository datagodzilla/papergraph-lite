import { appendFileSync } from "node:fs";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import os from "node:os";
import path from "node:path";
import { chromium, expect, test, type BrowserContext, type Page, type Request } from "@playwright/test";
import { cacheDir, harnessPort, runLogPath } from "./model-trial/paths";
import trial from "../tests/fixtures/answer_trial.json";
import { buildModelRecord, buildResults, errorDetail, outerErrorCode, PER_MODEL_DEADLINE_MS, PER_MODEL_TIMEOUT_MS, RESUME_LIMIT, mergeRecords, modelsFrom, originOf, shouldResume, sumBytes, unknownIds, withDeadline, type TrialFailure, type TrialOutcome } from "./model-trial/record";

// T-020 model trial. Not part of the normal suite: skipped unless MODEL_TRIAL=1. Run with its own config so the
// shared config's static servers and its two projects are not used:
//   cd web && MODEL_TRIAL=1 MODEL_TRIAL_IDS=<id>,<id> npx playwright test -c playwright.model-trial.config.ts e2e/model-trial.spec.ts
// One test per model id, so each model has its own timeout and its own pass or fail, and the results file is
// rewritten after every model, so finished results survive a later crash or timeout.
// The app's pages carry a content security policy that blocks the model hosts, so the trial runs on a harness page
// (e2e/model-trial/) bundled here with vite and served by a tiny local server that sends no policy.

// Loading the harness page and finding its function takes seconds; a hang here is recorded as TimeoutError.
const HARNESS_WAIT_MS = 60_000;
const WEB_ROOT = path.resolve(__dirname, "..");
const HARNESS = path.join(__dirname, "model-trial");
// The shared Chrome profile that holds the model cache; see paths.ts. Never deleted here.
const PROFILE_DIR = cacheDir(process.env.MODEL_TRIAL_CACHE_DIR, os.tmpdir());
const RESULTS_DIR = path.resolve(WEB_ROOT, "..", "eval", "results");
// Every run writes its full log here (ISSUE-017), so a failure can be read after the fact without MODEL_TRIAL_DEBUG.
// Outside the repository and overwritten each run; synthetic questions and model replies only.
const RUN_LOG = runLogPath(os.tmpdir());
const debugToTerminal = process.env.MODEL_TRIAL_DEBUG === "1";

/** One line to the run log, and to the terminal with MODEL_TRIAL_DEBUG=1. */
function logLine(line: string, terminal = debugToTerminal): void {
  appendFileSync(RUN_LOG, `${new Date().toISOString()} ${line}\n`);
  if (terminal) console.log(line);
}

const TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json",
  ".wasm": "application/wasm",
};

/** Serve a directory with no Content-Security-Policy header. */
// The port is fixed (paths.ts): cached weights belong to the page origin, and the origin includes the port.
function serve(dir: string, port: number): Promise<Server> {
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
  return new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(port, "127.0.0.1", () => resolve(server));
  });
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
    server = await serve(tmp, harnessPort(process.env.MODEL_TRIAL_PORT));
    localOrigin = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
    // Same style as score-metrics-2026-12-08T13-57-00Z.json: ISO time with dashes, then Z.
    await writeFile(RUN_LOG, "");
    logLine(`run start: node ${process.version} ${process.platform}/${process.arch}, web-llm ${webLlmVersion}, models ${ids.join(",")}`);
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
      // One persistent profile shared by every model and every run, so weights downloaded once stay cached (a cold
      // download of one model can take over 20 minutes on a slow link). The trial never deletes it. Models run one
      // after another and each context is closed in `finally`, so the profile lock is free for the next.
      let context: BrowserContext | undefined;
      let contextOpen = false;
      const seen = new Set<string>();
      const pending: Promise<number>[] = [];
      const tag = `[trial ${modelId}]`;
      // One deadline for the model, shared by every resume, under the test timeout: at the test timeout Playwright
      // abandons this body, and neither the record nor the cleanup would run.
      const deadlineAt = Date.now() + PER_MODEL_DEADLINE_MS;
      // The events of the attempt in progress; the context's close handler marks the current one.
      let events = { crashed: false, closed: false, navigated: false };

      const launch = async (): Promise<BrowserContext> => {
        await mkdir(PROFILE_DIR, { recursive: true });
        const ctx = await chromium.launchPersistentContext(PROFILE_DIR, {
          channel: "chrome",
          headless: false,
          // A Chrome window hidden behind others can be treated as occluded and throttled on macOS; the trial must not be.
          args: ["--disable-background-timer-throttling", "--disable-renderer-backgrounding", "--disable-backgrounding-occluded-windows"],
        });
        contextOpen = true;
        // Context level, so worker and service-worker traffic is counted too.
        ctx.on("request", (r) => seen.add(originOf(r.url())));
        ctx.on("requestfinished", (r) => pending.push(sizeOf(r)));
        ctx.on("close", () => {
          contextOpen = false;
          events.closed = true;
          logLine(`${tag} [browser closed]`);
        });
        // ISSUE-017: the page was lost mid-download. Log any other tab the browser opened.
        ctx.on("page", (p) => logLine(`${tag} [new page] ${p.url() || "(blank)"}`));
        return ctx;
      };

      /** One try: open the harness page and run the whole trial for this model in it. Never throws. */
      const attempt = async (): Promise<TrialOutcome | TrialFailure> => {
        events = { crashed: false, closed: false, navigated: false };
        const ev = events;
        let trialStarted = false;
        let page: Page | undefined;
        try {
          if (!context || !contextOpen) context = await launch();
          const p = await context.newPage();
          page = p;
          // The harness logs stages, outcomes and raw replies (synthetic) to its console. They always go to the run
          // log; with MODEL_TRIAL_DEBUG=1 they also go to the terminal.
          p.on("console", (m) => logLine(m.text()));
          p.on("pageerror", (e) => logLine(`${tag} [pageerror] ${errorDetail(e)}`));
          p.on("crash", () => {
            ev.crashed = true;
            logLine(`${tag} [page crash]`, true);
          });
          p.on("framenavigated", (f) => {
            if (f !== p.mainFrame()) return;
            if (trialStarted) ev.navigated = true;
            logLine(`${tag} [navigated] ${f.url()}${trialStarted ? " (during the trial)" : ""}`, trialStarted);
          });
          p.on("load", () => logLine(`${tag} [load event]`));
          p.on("requestfailed", (r) => logLine(`${tag} [request failed] ${originOf(r.url())} ${r.resourceType()} ${r.failure()?.errorText ?? "?"}`));
          p.on("close", () => {
            ev.closed = true;
            logLine(`${tag} [page closed]`);
          });
          await p.goto(`${localOrigin}/index.html`, { timeout: HARNESS_WAIT_MS });
          // Which GPU the browser offers (or none): the model needs WebGPU.
          logLine(
            `${tag} webgpu: ${await p.evaluate(async () => {
              const gpu = (navigator as unknown as { gpu?: { requestAdapter(): Promise<{ info?: { vendor?: string; architecture?: string } } | null> } }).gpu;
              if (!gpu) return "no navigator.gpu";
              const a = await gpu.requestAdapter();
              return a ? `adapter ${a.info?.vendor ?? "?"} ${a.info?.architecture ?? "?"}` : "no adapter";
            })}`,
          );
          // ISSUE-017: the model cache shrank between runs on a 97%-full disk, so Chrome may be evicting it. Log the
          // origin's usage and quota, and ask for persistent storage, which Chrome does not evict under pressure.
          logLine(
            `${tag} storage: ${await p.evaluate(async () => {
              const mb = (n?: number) => (n === undefined ? "?" : `${Math.round(n / 1_000_000)} MB`);
              const est = await navigator.storage.estimate();
              const persisted = await navigator.storage.persist().catch(() => false);
              return `usage ${mb(est.usage)} of quota ${mb(est.quota)}, persisted ${persisted}`;
            })}`,
            true,
          );
          await p.waitForFunction(() => typeof (window as unknown as { runModelTrial?: unknown }).runModelTrial === "function", undefined, {
            timeout: HARNESS_WAIT_MS,
          });
          trialStarted = true;
          // The deadline rejects as TrialTimeout and lands in the catch.
          return (await withDeadline(
            p.evaluate(
              ({ id, debug }) =>
                (window as unknown as { runModelTrial: (m: string, d: boolean) => Promise<unknown> }).runModelTrial(id, debug),
              // Always debug inside the page, so the stage lines reach the run log.
              { id: modelId, debug: true },
            ),
            Math.max(0, deadlineAt - Date.now()),
            "TrialTimeout",
          )) as TrialOutcome | TrialFailure;
        } catch (err) {
          logLine(`${tag} outer error: ${errorDetail(err)}`);
          logLine(`${tag} if the profile is locked, close any Chrome still using ${PROFILE_DIR}`);
          return { model_id: modelId, error: outerErrorCode(err, ev) }; // a fixed word, never the message
        } finally {
          // A page that navigated away is still open; close it so two harness pages never run at once.
          await page?.close().catch(() => {});
        }
      };

      let outcome: TrialOutcome | TrialFailure;
      let resumes = 0;
      try {
        for (;;) {
          outcome = await attempt();
          // A lost page is not a model failure: weights fetched so far stay cached, so load again (ISSUE-017).
          if ("error" in outcome && shouldResume(outcome.error, resumes) && Date.now() < deadlineAt) {
            resumes += 1;
            logLine(`${tag} resume ${resumes} of ${RESUME_LIMIT} after ${outcome.error}`, true);
            continue;
          }
          break;
        }
      } finally {
        await context?.close().catch(() => {});
      }
      if (resumes > 0) outcome = { ...outcome, resumes };
      const bytes = sumBytes(await Promise.all(pending));
      logLine(`${tag} result: ${"error" in outcome ? outcome.error : "finished"}; full log: ${RUN_LOG}`, true);
      await writeResults(buildModelRecord(outcome, [...seen], bytes, localOrigin)); // after each model
      expect("error" in outcome ? outcome.error : null, "model failed; see the results file").toBeNull();
    });
  }
});
