import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { chromium, expect, test, type BrowserContext, type Page } from "@playwright/test";
import { EVAL_RANK_TIMEOUT_S, MEDCPT_DTYPE, MEDCPT_MODEL_REPO, MEDCPT_REVISION, RERANK_TOP, medcptPinned } from "../../lib/config";
import {
  buildRankRun,
  copyCheckQuery,
  orderFromLabel,
  outsideOrigins,
  parseReference,
  rankRunFileName,
  rankWaitMs,
  runRecord,
  searchFailed,
  type BlockedRequest,
  type CopyCheckResult,
  type PairsFile,
  type RunRecord,
} from "./record";
import { withDeadline } from "../model-trial/record";

// M3 Task 4 (SPEC-025 D3, D4, D7; SPEC-001 AC15). Runs only through playwright.medcpt-live.config.ts, which serves the
// MedCPT eval build with its content security policy. A fresh Chrome profile means a cold cache, so every host the
// model download touches is seen (D3).
//   1. Copy check: the page's own MedCPT model scores eval/medcpt_pairs.json; each query's order must equal the order
//      of NCBI's PyTorch reference scores (eval/medcpt_reference_scores.json, from tools/medcpt/reference_scores.py).
//   2. Live run: each question in eval/questions.json is searched, the switch is turned on, and PubMed's top 50 and
//      MedCPT's order of them are recorded with the scoring time after load.
// Writes eval/results/rank-run-<UTC stamp>.json: ids, PMIDs, the PubMed query, times and origins. No text.

const REPO_ROOT = path.resolve(__dirname, "..", "..", "..");
const RESULTS_DIR = path.join(REPO_ROOT, "eval", "results");
const SITE = process.env.MEDCPT_SITE ?? "";
const SITE_ORIGIN = SITE ? new URL(SITE).origin : "";
const SEARCH_WAIT_MS = 60_000;
/** The first scoring call downloads the model with a cold cache; later ones reuse the browser's copy. */
const FIRST_LOAD_MS = 20 * 60_000;
/** SPEC-025 A3: the served build is the eval build, so its budget is EVAL_RANK_TIMEOUT_S. */
const RANK_WAIT_MS = rankWaitMs(EVAL_RANK_TIMEOUT_S);
const SETTLED = /^Order: (MedCPT \(top \d+\)|PubMed's \(MedCPT didn't load\))$/;

interface Question {
  id: string;
  question: string;
}

interface Watch {
  urls: string[];
  blocked: BlockedRequest[];
  modelBytes: number | null;
}

/** Records every request URL, the ONNX file's size, and anything the content security policy refused. */
function watch(context: BrowserContext): Watch {
  const w: Watch = { urls: [], blocked: [], modelBytes: null };
  context.on("request", (r) => w.urls.push(r.url()));
  context.on("response", (r) => {
    // The download may be redirected to a storage host with a hashed URL, so look at the first request in the chain.
    let first = r.request();
    while (first.redirectedFrom()) first = first.redirectedFrom()!;
    if (r.status() === 200 && /\.onnx$/.test(new URL(first.url()).pathname)) {
      const n = Number(r.headers()["content-length"]);
      if (Number.isFinite(n) && n > 0) w.modelBytes = n;
    }
  });
  return w;
}

async function attachPage(context: BrowserContext, w: Watch): Promise<Page> {
  const page = await context.newPage();
  // A refused fetch, script or worker shows up as a console error naming the URL and the directive.
  page.on("console", (m) => {
    const text = m.text();
    if (!/Content Security Policy/i.test(text)) return;
    const url = /'(https?:\/\/[^']+)'/.exec(text)?.[1] ?? /(https?:\/\/\S+)/.exec(text)?.[1];
    const directive = /"([a-z-]+-src)\b/.exec(text)?.[1] ?? /\b([a-z-]+-src)\b/.exec(text)?.[1] ?? "unknown";
    w.blocked.push({ origin: url ? new URL(url).origin : "unknown", directive });
  });
  return page;
}

/** Fills the question and searches; returns the shown PMIDs in PubMed's order, or null if no results came. */
async function search(page: Page, q: Question): Promise<{ query: string | null; pmids: string[] } | null> {
  await page.goto(SITE);
  await page.getByLabel("Your question").fill(q.question);
  await page.getByRole("button", { name: "Search PubMed" }).click();
  try {
    await page.getByTestId("article-card").first().waitFor({ state: "visible", timeout: SEARCH_WAIT_MS });
  } catch {
    return null;
  }
  const query = await page.getByLabel("Query sent to PubMed (you can edit it)").inputValue().catch(() => null);
  const pmids = await page.getByTestId("article-card").evaluateAll((els) => els.map((e) => e.getAttribute("data-pmid") ?? "").filter(Boolean));
  return { query, pmids };
}

/** Turns the switch on and waits for MedCPT's order or the fallback. */
async function rank(page: Page, q: Question, found: { query: string | null; pmids: string[] }, searchedAt: string): Promise<RunRecord> {
  const label = page.getByTestId("rank-order");
  await expect(label).toHaveText("Order: PubMed's");
  await page.getByLabel("Rank with MedCPT").check();
  await expect(label).toHaveText(SETTLED, { timeout: RANK_WAIT_MS });
  const order = orderFromLabel(await label.innerText());
  if (!order) throw new Error("unknown order label");
  const ms = await label.getAttribute("data-rank-ms");
  const shown = await page.getByTestId("article-card").evaluateAll((els) => els.map((e) => e.getAttribute("data-pmid") ?? "").filter(Boolean));
  return runRecord({
    questionId: q.id,
    query: found.query,
    searchedAt,
    pubmedTop: found.pmids.slice(0, RERANK_TOP),
    shown,
    order,
    rankMs: ms === null ? null : Number(ms),
  });
}

test.describe("MedCPT copy check and live ranking run @live", () => {
  test.skip(process.env.MEDCPT_LIVE !== "1", "run with -c playwright.medcpt-live.config.ts");

  test("the page's MedCPT matches NCBI's order, then ranks every question's top 50", async () => {
    expect(medcptPinned(), "pin MEDCPT_MODEL_REPO and MEDCPT_REVISION in web/lib/config.ts (SPEC-025 D1) first").toBe(true);
    const pairs = JSON.parse(await readFile(path.join(REPO_ROOT, "eval", "medcpt_pairs.json"), "utf8")) as PairsFile;
    const refPath = path.join(REPO_ROOT, "eval", "medcpt_reference_scores.json");
    const refRaw = await readFile(refPath, "utf8").catch(() => {
      throw new Error("eval/medcpt_reference_scores.json is missing: run tools/medcpt/reference_scores.py first");
    });
    const reference = parseReference(JSON.parse(refRaw), pairs);
    const questions = JSON.parse(await readFile(path.join(REPO_ROOT, "eval", "questions.json"), "utf8")) as Question[];
    expect(questions.length).toBeGreaterThan(0);

    const startedAt = new Date().toISOString();
    const file = path.join(RESULTS_DIR, rankRunFileName(startedAt));
    const model = { repo: MEDCPT_MODEL_REPO, revision: MEDCPT_REVISION, dtype: MEDCPT_DTYPE };
    const browser = await chromium.launch({ channel: "chrome", headless: process.env.MEDCPT_HEADED !== "1" });
    const context = await browser.newContext(); // fresh profile: cold cache (D3)
    const w = watch(context);
    const checks: CopyCheckResult[] = [];
    const runs: RunRecord[] = [];
    const save = async () => {
      await mkdir(RESULTS_DIR, { recursive: true });
      const out = buildRankRun({ startedAt, model, copyCheck: checks, origins: outsideOrigins(w.urls, SITE_ORIGIN), blocked: w.blocked, modelBytes: w.modelBytes, rankTimeoutS: EVAL_RANK_TIMEOUT_S, runs });
      await writeFile(file, JSON.stringify(out, null, 2) + "\n");
      return out;
    };

    try {
      // The scoring hook exists only once the switch is on the page, so the first question is searched first.
      const page = await attachPage(context, w);
      const [first, ...rest] = questions;
      let searchedAt = new Date().toISOString();
      const found = await search(page, first);
      expect(found, `${first.id}: no results, so the switch never appeared`).not.toBeNull();
      await expect(page.getByLabel("Rank with MedCPT"), "the served site is not the MedCPT eval build").toBeVisible();

      // 1. Copy check, with the page's own model (the first call downloads it).
      for (const q of pairs.queries) {
        const scoring = page.evaluate(
          async ([query, texts]: [string, string[]]) => {
            const hook = (window as unknown as Record<string, { score: (q: string, t: string[]) => Promise<number[]> } | undefined>).__papergraphMedcptEval;
            if (!hook) throw new Error("no MedCPT eval hook on the page");
            return hook.score(query, texts);
          },
          [q.text, q.passages.map((p) => p.text)] as [string, string[]],
        );
        const scores = await withDeadline(scoring, FIRST_LOAD_MS, "TimeoutError").catch((e: unknown) => {
          // Terminal only; the run file keeps the verdict, not the message.
          console.log(`[medcpt] copy check ${q.id}: scoring failed: ${e instanceof Error ? e.message : String(e)}`);
          return [] as number[];
        });
        const c = copyCheckQuery(q, reference, scores);
        checks.push(c);
        console.log(`[medcpt] copy check ${c.queryId}: ${c.same ? "same order" : `differs (browser ${c.browserOrder.join(" ") || "no scores"}, reference ${c.referenceOrder.join(" ")})`}`);
      }
      await save();

      // 2. Live run: the first question on the same page, then one fresh page per question.
      runs.push(await rank(page, first, found!, searchedAt));
      await page.close();
      await save();
      for (const q of rest) {
        const p = await attachPage(context, w);
        searchedAt = new Date().toISOString();
        try {
          const f = await search(p, q);
          runs.push(f ? await rank(p, q, f, searchedAt) : searchFailed(q.id, searchedAt));
        } finally {
          await p.close().catch(() => {});
        }
        const r = runs[runs.length - 1];
        console.log(`[medcpt] ${r.questionId}: ${r.status}${r.rankMs !== null ? ` ${r.rankMs} ms` : ""}`);
        await save();
      }
    } finally {
      await context.close().catch(() => {});
      await browser.close().catch(() => {});
    }

    const out = await save();
    console.log(`[medcpt] wrote ${path.relative(REPO_ROOT, file)}; origins: ${out.origins.join(", ")}; model bytes: ${out.modelBytes ?? "unknown"}`);
    expect(out.blocked, "requests the content security policy refused (SPEC-025 D3: amend, then allowlist)").toEqual([]);
    expect(out.copyCheck.pass, "copy check (SPEC-025 D7): open an issue-log entry; never relax the check").toBe(true);
    expect(runs).toHaveLength(questions.length);
  });
});
