import { mkdir, readFile, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { chromium, expect, test, type BrowserContext, type Page } from "@playwright/test";
import { cacheDir, harnessPort } from "./model-trial/paths";
import { withDeadline } from "./model-trial/record";
import { allResultPmids } from "./support/all-result-pages";
import { LAUNCH_ABORT_MESSAGE, LAUNCH_DEADLINE_MS, answerStepsFrom, citationProblemsFrom, searchStepsFrom, droppedClaimsFrom, missingWordsFrom, answersFileName, stopReason, buildAnswersFile, claimsFromDom, classifyText, deadlineFor, failureCodeOf, modelLoadedBy, shouldAbortLaunch, FIRST_QUESTION_DEADLINE_MS, QUESTION_DEADLINE_MS, type QuestionRecord } from "./answers-live/record";
import { ANSWER_MODEL_ID } from "../lib/config";
import { STORAGE_KEY } from "../lib/diagnostics";

// T-023, SPEC-001 AC14 (R24) live answer eval. Not part of the normal suite: skipped unless ANSWER_EVAL=1, and run
// with its own config (the site is served on the model trial's port so the cached model weights are found):
//   cd web && NEXT_PUBLIC_BASE_PATH=/papergraph-lite npm run build
//   ANSWER_EVAL=1 npx playwright test -c playwright.answers-live.config.ts
// It runs eval/questions.json through the real built site with the pinned model in headed Chrome, on the model
// trial's Chrome profile (paths.ts), and writes eval/results/answers-<UTC stamp>.json. The file holds the question,
// PMIDs, outcome and, for an answer, the model's own sentences with the sentence ids they cite. No abstract text.
// Never run this from a script or CI: it downloads or loads a 1.8 GB model and calls live PubMed.

const WEB_ROOT = path.resolve(__dirname, "..");
const RESULTS_DIR = path.resolve(WEB_ROOT, "..", "eval", "results");
const PROFILE_DIR = cacheDir(process.env.ANSWER_EVAL_CACHE_DIR ?? process.env.MODEL_TRIAL_CACHE_DIR, os.tmpdir());
const SITE = `http://127.0.0.1:${harnessPort(process.env.MODEL_TRIAL_PORT)}/papergraph-lite/`;

const SEARCH_WAIT_MS = 60_000;
const ANSWER_BUTTON = /Write a short answer \(downloads about 1800 MB\)/;
const STATUS_TEXT = /^(Answer held back: (citation|relevance|grounding|number|safety) check|No answer this time\.|Not enough evidence in these abstracts to answer\.)$/;

class LaunchAbort extends Error {}

const enabled = process.env.ANSWER_EVAL === "1";

interface Question {
  id: string;
  question: string;
}

/** The served site is not the answer-eval build (SPEC-017 D3), so no held-back words could be read: stop the run. */
class WrongBuild extends Error {}
const WRONG_BUILD_MESSAGE =
  "The site served is not the answer-eval build (no data-answer-eval-hook). Stop any server on the eval port, run npm run build:answers-eval, and run again.";

/** One question on a fresh page: search, ask for the answer, wait for an outcome. Throws on timeout or a lost page. */
async function runQuestion(page: Page, q: Question): Promise<QuestionRecord> {
  await page.goto(SITE);
  await page.getByLabel("Your question").fill(q.question);
  const searchedAt = new Date().toISOString();
  await page.getByRole("button", { name: "Search PubMed" }).click();
  try {
    await page.getByTestId("article-card").first().waitFor({ state: "visible", timeout: SEARCH_WAIT_MS });
  } catch {
    // ISSUE-019 row 25: keep the search run's step codes (no text); none saved means it was still searching.
    const steps = searchStepsFrom(await page.evaluate((k) => localStorage.getItem(k), STORAGE_KEY), searchedAt);
    return { questionId: q.id, question: q.question, pmids: [], status: "failed", code: "search_failed", ...(steps ? { steps } : {}) };
  }
  // Every listed paper, on every page (SPEC-030 D5): the answer can quote a paper past page 1, and citesOwnResults needs them all.
  const pmids = await allResultPmids(page);
  const button = page.getByRole("button", { name: ANSWER_BUTTON });
  try {
    await expect(button).toBeEnabled({ timeout: 10_000 });
  } catch {
    // No WebGPU, or the button never came up: nothing to evaluate.
    return { questionId: q.id, question: q.question, pmids, status: "failed", code: "no_outcome" };
  }
  // A reused server may still serve out/, which has no hook: fail loudly rather than record "no words" (D3 review).
  if ((await page.locator('section[data-answer-eval-hook="1"]').count()) === 0) throw new WrongBuild(WRONG_BUILD_MESSAGE);
  const clickedAt = new Date().toISOString();
  await button.click();
  const answer = page.getByTestId("answer");
  const message = page.getByRole("status").filter({ hasText: STATUS_TEXT });
  // The deadline is the caller's: withDeadline rejects as TimeoutError and the page is closed.
  await answer.or(message).first().waitFor({ state: "visible", timeout: 0 });
  // ISSUE-019: the run's diagnostics step codes (no text), so a "No answer this time." can be told apart.
  const steps = answerStepsFrom(await page.evaluate((k) => localStorage.getItem(k), STORAGE_KEY), clickedAt);
  const withSteps = steps ? { steps } : {};
  if (await answer.isVisible()) {
    const items = await answer.locator("li").evaluateAll((lis) =>
      lis.map((li) => {
        const hrefs = [...li.querySelectorAll("a")].map((a) => a.getAttribute("href") ?? "");
        const copy = li.cloneNode(true) as HTMLElement;
        copy.querySelectorAll("a").forEach((a) => a.remove());
        return { text: copy.textContent ?? "", hrefs };
      }),
    );
    // SPEC-021 D7: the eval build marks how many claims grounding dropped, and their words.
    const droppedClaims = droppedClaimsFrom(await answer.getAttribute("data-dropped-claims"));
    const dropWords = missingWordsFrom(await answer.getAttribute("data-held-back-words"));
    const drops = { ...(droppedClaims !== undefined ? { droppedClaims } : {}), ...(dropWords ? { missingWords: dropWords } : {}) };
    return { questionId: q.id, question: q.question, pmids, status: "answered", claims: claimsFromDom(items), ...withSteps, ...drops };
  }
  const outcome = classifyText((await message.first().innerText()) ?? "");
  if (!outcome) return { questionId: q.id, question: q.question, pmids, status: "failed", code: "no_outcome", ...withSteps };
  // SPEC-017 D3: on the answer-eval build, a grounding hold-back names the words it failed on.
  const missingWords = missingWordsFrom(await message.first().getAttribute("data-held-back-words"));
  // SPEC-022 D7: and a citation hold-back names its problem lines.
  const citationProblems = citationProblemsFrom(await message.first().getAttribute("data-citation-problems"));
  return {
    questionId: q.id,
    question: q.question,
    pmids,
    ...outcome,
    ...withSteps,
    ...(missingWords ? { missingWords } : {}),
    ...(citationProblems ? { citationProblems } : {}),
  };
}

test.describe("answer eval @live_llm", () => {
  test.skip(!enabled, "set ANSWER_EVAL=1 to run the live answer eval");
  test.describe.configure({ mode: "default", timeout: FIRST_QUESTION_DEADLINE_MS + 9 * QUESTION_DEADLINE_MS + 5 * 60_000 });

  test("runs every question through the real site with the pinned model", async () => {
    const questions = JSON.parse(await readFile(path.join(WEB_ROOT, "..", "eval", "questions.json"), "utf8")) as Question[];
    expect(questions.length).toBeGreaterThan(0);
    const startedAt = new Date().toISOString();
    const file = path.join(RESULTS_DIR, answersFileName(startedAt));
    const records: QuestionRecord[] = [];
    let context: BrowserContext | undefined;
    let modelLoadedOnce = false;
    let launchFailures = 0;
    const tag = `[answers ${ANSWER_MODEL_ID}]`;

    const launch = async (): Promise<BrowserContext> => {
      await mkdir(PROFILE_DIR, { recursive: true });
      return chromium.launchPersistentContext(PROFILE_DIR, {
        channel: "chrome",
        headless: false,
        // A Chrome window hidden behind others can be throttled on macOS; the eval must not be.
        args: ["--disable-background-timer-throttling", "--disable-renderer-backgrounding", "--disable-backgrounding-occluded-windows"],
      });
    };

    try {
      for (const q of questions) {
        let page: Page | undefined;
        let record: QuestionRecord;
        try {
          // A lost browser (closed by the user, or crashed) is reopened for the next question. The launch has its own
          // deadline; two failures in a row (usually the trial's Chrome still holds the profile) stop the whole run.
          if (!context) {
            try {
              context = await withDeadline(launch(), LAUNCH_DEADLINE_MS, "TimeoutError");
              launchFailures = 0;
            } catch {
              launchFailures += 1;
              if (shouldAbortLaunch(launchFailures)) throw new LaunchAbort(LAUNCH_ABORT_MESSAGE);
              throw new Error("Page closed: launch failed");
            }
          }
          page = await withDeadline(context.newPage(), LAUNCH_DEADLINE_MS, "TimeoutError");
          record = await withDeadline(runQuestion(page, q), deadlineFor(modelLoadedOnce), "TimeoutError");
          if (modelLoadedBy(record)) modelLoadedOnce = true;
        } catch (err) {
          if (err instanceof LaunchAbort || err instanceof WrongBuild) throw err;
          // A fixed word, never the message.
          record = { questionId: q.id, question: q.question, pmids: [], status: "failed", code: failureCodeOf(err) };
          if (record.code === "page_lost") {
            await context?.close().catch(() => {});
            context = undefined;
          }
        } finally {
          await page?.close().catch(() => {});
        }
        records.push(record);
        console.log(`${tag} ${q.id}: ${record.status}${record.code ? ` (${record.code})` : ""}${record.check ? ` (${record.check})` : ""}${record.steps ? ` [${stopReason(record.steps)}]` : ""}${record.missingWords ? ` missing words: ${record.missingWords.join(", ")}` : ""}`);
        // Rewritten after every question, so finished results survive a later crash.
        await mkdir(RESULTS_DIR, { recursive: true });
        await writeFile(file, JSON.stringify(buildAnswersFile(startedAt, ANSWER_MODEL_ID, records), null, 2) + "\n");
      }
    } finally {
      await context?.close().catch(() => {});
    }
    console.log(`${tag} wrote ${path.relative(WEB_ROOT, file)}; next: npm run eval:answers`);
    expect(records).toHaveLength(questions.length);
  });
});
