// T-023 fix round 1b: answers files stay out of git (only a summary is committed), the first-load deadline,
// the default Playwright config, and the browser-launch guard. Synthetic data only.
import { execFileSync, spawnSync } from "node:child_process";
import { copyFileSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";

import config from "../../playwright.config";
import {
  FIRST_QUESTION_DEADLINE_MS,
  LAUNCH_ABORT_MESSAGE,
  QUESTION_DEADLINE_MS,
  buildAnswersFile,
  deadlineFor,
  modelLoadedBy,
  shouldAbortLaunch,
  claimsFromDom,
  type QuestionRecord,
} from "../../e2e/answers-live/record";
import { buildSummary, newestAnswersFile, runEvalAnswers, summaryFileName } from "../../scripts/eval-answers";

const REPO = path.resolve(__dirname, "..", "..", "..");
const SECRET_CLAIM = "Zebra-gate claim text that must never be committed.";
const SECRET_QUESTION = "Quokka question text that must never be committed?";

const records: QuestionRecord[] = [
  // SPEC-023 D10: the record is built the way the live eval builds it, from the shown quote and its links.
  { questionId: "Q01", question: SECRET_QUESTION, pmids: ["90000001"], status: "answered", claims: claimsFromDom([{ text: SECRET_CLAIM, hrefs: ["#s-90000001:2", "#s-90000001:3"] }]) },
  { questionId: "Q02", question: SECRET_QUESTION, pmids: ["90000002"], status: "held_back", check: "number" },
  { questionId: "Q03", question: SECRET_QUESTION, pmids: [], status: "failed", code: "timeout" },
];

describe("git ignore for the answers files", () => {
  // `make check-committed` runs this suite in a git-archive copy with no .git, where git check-ignore exits 128.
  // Then the same check runs in a scratch repository holding the repo's own .gitignore. Any other error fails the
  // test instead of reading as "not ignored".
  let scratch: string | undefined;
  const scratchRepo = (): string => {
    if (scratch) return scratch;
    const dir = mkdtempSync(path.join(os.tmpdir(), "gitignore-check-"));
    execFileSync("git", ["init", "-q"], { cwd: dir, stdio: "ignore" });
    copyFileSync(path.join(REPO, ".gitignore"), path.join(dir, ".gitignore"));
    return (scratch = dir);
  };
  const checkIgnore = (rel: string, cwd: string) =>
    spawnSync("git", ["check-ignore", "--no-index", "-q", rel], { cwd, stdio: "ignore" }).status;
  const ignored = (rel: string): boolean => {
    let status = checkIgnore(rel, REPO);
    if (status === 128) status = checkIgnore(rel, scratchRepo());
    if (status !== 0 && status !== 1) throw new Error(`git check-ignore exited ${String(status)} for ${rel}`);
    return status === 0;
  };
  it("ignores a full answers file", () => {
    expect(ignored("eval/results/answers-20261209T120000Z.json")).toBe(true);
    expect(ignored("eval/results/answers-2026-12-09T12-00-00Z.json")).toBe(true);
  });
  it("does not ignore the summary or the model-trial files", () => {
    expect(ignored("eval/results/answers-summary-20261209T120000Z.json")).toBe(false);
    expect(ignored("eval/results/answers-summary-2026-12-09T12-00-00Z.json")).toBe(false);
    expect(ignored("eval/results/model-trial-2026-12-09T12-49-36Z.json")).toBe(false);
  });
});

describe("the committed summary", () => {
  const file = buildAnswersFile("2026-12-09T14:05:06.789Z", "Synthetic-Model", records);
  it("has the model, start time, per-question ids and the M2 counts", () => {
    expect(buildSummary(file)).toEqual({
      modelId: "Synthetic-Model",
      startedAt: "2026-12-09T14:05:06.789Z",
      counts: { total: 3, answered: 1, answeredWithDrops: 0, everyAnswerCitesOwnResults: true, byStatus: { answered: 1, "held_back:number": 1, "failed:timeout": 1 } },
      questions: [
        { questionId: "Q01", status: "answered", pmids: ["90000001"], citedSentenceIds: [["90000001:2", "90000001:3"]] },
        { questionId: "Q02", status: "held_back:number", pmids: ["90000002"], citedSentenceIds: [] },
        { questionId: "Q03", status: "failed:timeout", pmids: [], citedSentenceIds: [] },
      ],
    });
  });
  it("holds no claim text and no question text", () => {
    const json = JSON.stringify(buildSummary(file));
    expect(json).not.toContain(SECRET_CLAIM);
    expect(json).not.toContain("Zebra");
    expect(json).not.toContain(SECRET_QUESTION);
    expect(json).not.toContain("Quokka");
  });
  it("is named answers-summary-<same stamp>.json", () => {
    expect(summaryFileName("answers-2026-12-09T14-05-06Z.json")).toBe("answers-summary-2026-12-09T14-05-06Z.json");
  });
  it("is written next to the answers file by runEvalAnswers, and is never picked as the newest answers file", async () => {
    const dir = mkdtempSync(path.join(os.tmpdir(), "answers-sum-"));
    writeFileSync(path.join(dir, "answers-2026-12-09T14-05-06Z.json"), JSON.stringify(file));
    await runEvalAnswers({ resultsDir: dir, env: {}, print: () => {} });
    const written = readdirSync(dir).sort();
    expect(written).toEqual(["answers-2026-12-09T14-05-06Z.json", "answers-summary-2026-12-09T14-05-06Z.json"]);
    const text = readFileSync(path.join(dir, "answers-summary-2026-12-09T14-05-06Z.json"), "utf8");
    expect(text).not.toContain("Zebra");
    expect(text).not.toContain("Quokka");
    // A later stamp on the summary must not make it the "newest answers file".
    writeFileSync(path.join(dir, "answers-summary-2026-12-31T00-00-00Z.json"), "{}");
    expect(path.basename(newestAnswersFile(dir)!)).toBe("answers-2026-12-09T14-05-06Z.json");
  });
});

describe("first-load deadline follows the model, not the question number", () => {
  const rec = (status: QuestionRecord["status"], extra: Partial<QuestionRecord> = {}): QuestionRecord => ({ questionId: "Q", question: "q", pmids: [], status, ...extra });
  it("uses the long deadline until a question has finished the answer step", () => {
    expect(deadlineFor(false)).toBe(FIRST_QUESTION_DEADLINE_MS);
    expect(deadlineFor(true)).toBe(QUESTION_DEADLINE_MS);
    expect(FIRST_QUESTION_DEADLINE_MS).toBeGreaterThan(QUESTION_DEADLINE_MS);
  });
  it("counts an answer or a held-back answer as a finished model run, and nothing that stopped earlier", () => {
    expect(modelLoadedBy(rec("answered"))).toBe(true);
    expect(modelLoadedBy(rec("held_back", { check: "citation" }))).toBe(true);
    expect(modelLoadedBy(rec("failed", { code: "search_failed" }))).toBe(false);
    expect(modelLoadedBy(rec("failed", { code: "timeout" }))).toBe(false);
    expect(modelLoadedBy(rec("not_enough_evidence"))).toBe(false);
    expect(modelLoadedBy(rec("no_answer"))).toBe(false);
  });
});

describe("browser launch guard", () => {
  it("aborts after 2 consecutive launch failures, with a clear message", () => {
    expect(shouldAbortLaunch(0)).toBe(false);
    expect(shouldAbortLaunch(1)).toBe(false);
    expect(shouldAbortLaunch(2)).toBe(true);
    expect(shouldAbortLaunch(3)).toBe(true);
    expect(LAUNCH_ABORT_MESSAGE).toBe("Could not open Chrome with the trial profile. Close any Chrome using it and run again.");
  });
});

describe("the default Playwright config leaves the live specs to their own configs", () => {
  const projects = config.projects ?? [];
  const ignores = (name: string, file: string): boolean => {
    const p = projects.find((x) => x.name === name)!;
    const list = ([] as unknown[]).concat(p.testIgnore ?? []);
    return list.some((r) => r instanceof RegExp && r.test(file));
  };
  it("metrics-off and metrics-on ignore answers-live and model-trial", () => {
    for (const name of ["metrics-off", "metrics-on"]) {
      expect(ignores(name, "/w/e2e/answers-live.spec.ts")).toBe(true);
      expect(ignores(name, "/w/e2e/model-trial.spec.ts")).toBe(true);
      expect(ignores(name, "/w/e2e/answer.spec.ts")).toBe(true);
      // M3 Task 4: the MedCPT copy check and live run has its own config too.
      expect(ignores(name, "/w/e2e/medcpt-live/copy-and-run.spec.ts")).toBe(true);
      expect(ignores(name, "/w/e2e/results.spec.ts")).toBe(false);
      expect(ignores(name, "/w/e2e/guards.spec.ts")).toBe(false);
    }
  });
  it("the fake-model project still matches only answer.spec.ts", () => {
    const fake = projects.find((x) => x.name === "fake-model")!;
    expect(String(fake.testMatch)).toBe(String(/answer\.spec\.ts/));
    expect((fake.testMatch as RegExp).test("/w/e2e/answers-live.spec.ts")).toBe(false);
  });
});
