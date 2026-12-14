/**
 * eval:search:upload - send the weekly search run to LangSmith (SPEC-029 D4). Node only, never the browser.
 *
 *   npm run eval:search:upload
 *
 * Reads the one score-search-*.json in ../eval/weekly/ and uploads one example per question: the question id,
 * query and run date as inputs, the status and PMIDs as outputs. PMIDs and ids only, no paper text. With no
 * LANGSMITH_API_KEY it does nothing and says so; the `langsmith` package loads only when a key is present.
 */
import { appendFile, readdir, readFile } from "node:fs/promises";
import path from "node:path";

import { type LangSmithLike, type UploadDeps } from "./eval-upload";
import { WEEKLY_DIR } from "./weekly-dir";

export const SEARCH_DATASET_NAME = "papergraph-lite-search";

/** The fields of a committed score-search file that the upload uses. */
export interface ScoreSearchFile {
  date: string;
  runs: { questionId: string; status: string; query: string; pmids: string[] }[];
  score: { hitAt5: number; complete: boolean; unrated: { questionId: string; pmid: string }[] };
}

export interface SearchPayload {
  inputs: { questionId: string; query: string; runDate: string };
  outputs: { status: string; pmids: string[]; unrated: string[] };
  metadata: { hitAt5: number; complete: boolean; file: string };
}

/** Folder access, injectable so tests need no disk. (FsLike cannot list a folder.) */
export interface FolderFiles {
  list(dir: string): Promise<string[]>;
  read(path: string): Promise<string>;
}

const nodeFolder: FolderFiles = {
  list: (dir) => readdir(dir),
  read: (p) => readFile(p, "utf8"),
};

/** One payload per question: the top 5 PMIDs and the PMIDs of that question that still lack a rating. */
export function toSearchPayloads(file: ScoreSearchFile, fileName: string): SearchPayload[] {
  return file.runs.map((r) => ({
    inputs: { questionId: r.questionId, query: r.query, runDate: file.date },
    outputs: {
      status: r.status,
      pmids: r.pmids.slice(0, 5),
      unrated: file.score.unrated.filter((u) => u.questionId === r.questionId).map((u) => u.pmid),
    },
    metadata: { hitAt5: file.score.hitAt5, complete: file.score.complete, file: fileName },
  }));
}

async function realClient(apiKey: string): Promise<LangSmithLike> {
  const { Client } = await import("langsmith");
  return new Client({ apiKey }) as unknown as LangSmithLike;
}

export interface UploadOutcome {
  status: "uploaded" | "skipped_no_key";
  /** Examples sent to LangSmith; 0 when skipped. */
  count: number;
}

/** The line the script prints (plan Task 1 and the gate Step 4). */
export function uploadMessage(o: UploadOutcome): string {
  return o.status === "uploaded"
    ? `Uploaded ${o.count} examples to LangSmith dataset ${SEARCH_DATASET_NAME}.`
    : "LangSmith upload skipped: LANGSMITH_API_KEY is not set.";
}

/** Upload the single score-search file in `dir`. Throws a plain Error unless the folder holds exactly one. */
export async function uploadSearchRun(
  dir: string,
  env: Record<string, string | undefined>,
  deps: UploadDeps & { files?: FolderFiles } = {},
): Promise<"uploaded" | "skipped_no_key"> {
  return (await uploadSearchRunCounted(dir, env, deps)).status;
}

/** Same as uploadSearchRun, but also reports how many examples were uploaded. */
export async function uploadSearchRunCounted(
  dir: string,
  env: Record<string, string | undefined>,
  deps: UploadDeps & { files?: FolderFiles } = {},
): Promise<UploadOutcome> {
  const apiKey = env.LANGSMITH_API_KEY?.trim();
  if (!apiKey) return { status: "skipped_no_key", count: 0 };
  const files = deps.files ?? nodeFolder;
  const found = (await files.list(dir)).filter((n) => /^score-search-.*\.json$/.test(n));
  if (found.length !== 1) {
    throw new Error(`Expected exactly one score-search-*.json in eval/weekly, found ${found.length}.`);
  }
  const payloads = toSearchPayloads(JSON.parse(await files.read(path.join(dir, found[0]))) as ScoreSearchFile, found[0]);
  const client = await (deps.makeClient ?? realClient)(apiKey);
  if (!(await client.hasDataset({ datasetName: SEARCH_DATASET_NAME }))) {
    await client.createDataset(SEARCH_DATASET_NAME, { description: "PaperGraph Lite weekly live search run: query and PMIDs per question. No paper text." });
  }
  await client.createExamples({
    datasetName: SEARCH_DATASET_NAME,
    inputs: payloads.map((p) => ({ ...p.inputs })),
    outputs: payloads.map((p) => ({ ...p.outputs })),
    metadata: payloads.map((p) => ({ ...p.metadata })),
  });
  return { status: "uploaded", count: payloads.length };
}

/** Where the outcome is reported, injectable so tests need no console or files. */
export interface ReportIo {
  log(line: string): void;
  appendSummary(file: string, text: string): Promise<void>;
}

const SKIP_SENTENCE = "LANGSMITH_API_KEY is not set, so this run's score is kept only as an artifact.";

/**
 * Print the outcome line. SPEC-029 A1 (ISSUE-027): inside GitHub Actions a skip also prints a warning annotation
 * and appends the same sentence to the job summary, so a missing key shows on the run. The exit code is unchanged.
 */
export async function reportOutcome(o: UploadOutcome, env: Record<string, string | undefined>, io: ReportIo): Promise<void> {
  io.log(uploadMessage(o));
  if (o.status !== "skipped_no_key" || env.GITHUB_ACTIONS !== "true") return;
  io.log(`::warning title=LangSmith upload skipped::${SKIP_SENTENCE}`);
  if (env.GITHUB_STEP_SUMMARY) await io.appendSummary(env.GITHUB_STEP_SUMMARY, `${SKIP_SENTENCE}\n`);
}

async function main(): Promise<void> {
  const outcome = await uploadSearchRunCounted(WEEKLY_DIR, process.env);
  await reportOutcome(outcome, process.env, { log: (l) => console.log(l), appendSummary: (f, t) => appendFile(f, t, "utf8") });
}

if (/search-upload\.[cm]?[jt]s$/.test(process.argv[1] ?? "")) {
  main().catch((e: unknown) => {
    console.error(e instanceof Error ? `${e.name}: ${e.message}` : "Upload failed.");
    process.exitCode = 1;
  });
}
