import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it, vi } from "vitest";

import { reportOutcome, SEARCH_DATASET_NAME, toSearchPayloads, uploadMessage, uploadSearchRun, uploadSearchRunCounted, type ScoreSearchFile } from "../../scripts/search-upload";
import type { LangSmithLike } from "../../scripts/eval-upload";

const FILE_NAME = "score-search-2030-01-05T06-00-00Z.json";

function syntheticFile(): ScoreSearchFile {
  return {
    date: "2030-01-05T06:00:00.000Z",
    runs: [
      { questionId: "Q01", status: "ok", query: "alpha beta gamma", pmids: ["101", "102", "103", "104", "105", "106", "107"] },
      { questionId: "Q02", status: "ok", query: "delta epsilon", pmids: ["201", "202"] },
      { questionId: "Q03", status: "error", query: "", pmids: [] },
    ],
    score: {
      hitAt5: 0.667,
      complete: false,
      unrated: [
        { questionId: "Q01", pmid: "111" },
        { questionId: "Q02", pmid: "222" },
      ],
    },
  };
}

function fakeClient(hasDataset: boolean) {
  const calls: { op: string; args: unknown[] }[] = [];
  const client: LangSmithLike = {
    hasDataset: async (a) => (calls.push({ op: "hasDataset", args: [a] }), hasDataset),
    createDataset: async (...a) => (calls.push({ op: "createDataset", args: a }), {}),
    createExamples: async (a) => (calls.push({ op: "createExamples", args: [a] }), {}),
  };
  return { client, calls };
}

function filesFor(names: string[], content: unknown = syntheticFile()) {
  return {
    list: async () => names,
    read: async () => JSON.stringify(content),
  };
}

describe("toSearchPayloads", () => {
  it("builds one payload per question with top-5 PMIDs and that question's unrated PMIDs", () => {
    const payloads = toSearchPayloads(syntheticFile(), FILE_NAME);
    expect(payloads).toHaveLength(3);
    expect(payloads[0]).toEqual({
      inputs: { questionId: "Q01", query: "alpha beta gamma", runDate: "2030-01-05T06:00:00.000Z" },
      outputs: { status: "ok", pmids: ["101", "102", "103", "104", "105"], unrated: ["111"] },
      metadata: { hitAt5: 0.667, complete: false, file: FILE_NAME },
    });
    expect(payloads[1].outputs.unrated).toEqual(["222"]);
    expect(payloads[2].outputs).toEqual({ status: "error", pmids: [], unrated: [] });
  });

  it("holds no title, abstract or text field", () => {
    expect(JSON.stringify(toSearchPayloads(syntheticFile(), FILE_NAME))).not.toMatch(/title|abstract|text/i);
  });
});

describe("uploadSearchRun", () => {
  it("skips with no key and never builds a client", async () => {
    const makeClient = vi.fn();
    const result = await uploadSearchRun("../eval/weekly", {}, { makeClient, files: filesFor([FILE_NAME]) });
    expect(result).toBe("skipped_no_key");
    expect(makeClient).not.toHaveBeenCalled();
  });

  it("creates the papergraph-lite-search dataset when missing, then one createExamples call", async () => {
    const { client, calls } = fakeClient(false);
    const result = await uploadSearchRun("../eval/weekly", { LANGSMITH_API_KEY: "fake-key" }, { makeClient: () => client, files: filesFor([FILE_NAME]) });
    expect(result).toBe("uploaded");
    expect(SEARCH_DATASET_NAME).toBe("papergraph-lite-search");
    const create = calls.find((c) => c.op === "createDataset");
    expect(create?.args[0]).toBe("papergraph-lite-search");
    const examples = calls.filter((c) => c.op === "createExamples");
    expect(examples).toHaveLength(1);
    const arg = examples[0].args[0] as { datasetName: string; inputs: unknown[]; outputs: unknown[]; metadata: unknown[] };
    expect(arg.datasetName).toBe("papergraph-lite-search");
    expect(arg.inputs).toHaveLength(3);
    expect(arg.outputs).toHaveLength(3);
    expect(arg.metadata).toHaveLength(3);
  });

  it("reports the planned line with the real example count", async () => {
    const { client } = fakeClient(true);
    const deps = { makeClient: () => client, files: filesFor([FILE_NAME]) };
    const outcome = await uploadSearchRunCounted("../eval/weekly", { LANGSMITH_API_KEY: "fake-key" }, deps);
    expect(uploadMessage(outcome)).toBe("Uploaded 3 examples to LangSmith dataset papergraph-lite-search.");
    expect(outcome).toEqual({ status: "uploaded", count: 3 });
    expect(uploadMessage({ status: "skipped_no_key", count: 0 })).toBe("LangSmith upload skipped: LANGSMITH_API_KEY is not set.");
  });

  it("does not recreate an existing dataset", async () => {
    const { client, calls } = fakeClient(true);
    await uploadSearchRun("../eval/weekly", { LANGSMITH_API_KEY: "fake-key" }, { makeClient: () => client, files: filesFor([FILE_NAME]) });
    expect(calls.some((c) => c.op === "createDataset")).toBe(false);
  });

  it("ignores other files and refuses a folder with zero result files", async () => {
    const { client } = fakeClient(true);
    await expect(
      uploadSearchRun("../eval/weekly", { LANGSMITH_API_KEY: "fake-key" }, { makeClient: () => client, files: filesFor([".gitkeep", "notes.txt"]) }),
    ).rejects.toThrow(/eval\/weekly/);
  });

  it("refuses a folder with two result files", async () => {
    const { client } = fakeClient(true);
    await expect(
      uploadSearchRun(
        "../eval/weekly",
        { LANGSMITH_API_KEY: "fake-key" },
        { makeClient: () => client, files: filesFor([FILE_NAME, "score-search-2030-01-12T06-00-00Z.json"]) },
      ),
    ).rejects.toThrow(/eval\/weekly/);
  });
});

describe("a skipped upload shows on the run (SPEC-029 A1, ISSUE-027)", () => {
  // Run 49144866757 skipped its upload with no key and stayed green; nobody saw it until the dataset was checked.
  const SENTENCE = "LANGSMITH_API_KEY is not set, so this run's score is kept only as an artifact.";
  const SKIPPED = { status: "skipped_no_key", count: 0 } as const;
  const record = () => {
    const logs: string[] = [];
    const appended: [string, string][] = [];
    return { logs, appended, io: { log: (l: string) => void logs.push(l), appendSummary: async (f: string, t: string) => void appended.push([f, t]) } };
  };

  it("inside GitHub Actions, a skip prints a warning annotation and appends the sentence to the job summary", async () => {
    const r = record();
    await reportOutcome(SKIPPED, { GITHUB_ACTIONS: "true", GITHUB_STEP_SUMMARY: "/runner/summary.md" }, r.io);
    expect(r.logs).toEqual([
      "LangSmith upload skipped: LANGSMITH_API_KEY is not set.",
      `::warning title=LangSmith upload skipped::${SENTENCE}`,
    ]);
    expect(r.appended).toEqual([["/runner/summary.md", `${SENTENCE}\n`]]);
  });

  it("outside GitHub Actions, a skip prints only its usual line", async () => {
    const r = record();
    await reportOutcome(SKIPPED, { GITHUB_STEP_SUMMARY: "/runner/summary.md" }, r.io);
    expect(r.logs).toEqual(["LangSmith upload skipped: LANGSMITH_API_KEY is not set."]);
    expect(r.appended).toEqual([]);
  });

  it("an upload that ran prints neither, even inside GitHub Actions", async () => {
    const r = record();
    await reportOutcome({ status: "uploaded", count: 10 }, { GITHUB_ACTIONS: "true", GITHUB_STEP_SUMMARY: "/runner/summary.md" }, r.io);
    expect(r.logs).toEqual(["Uploaded 10 examples to LangSmith dataset papergraph-lite-search."]);
    expect(r.appended).toEqual([]);
  });

  it("still warns when Actions gives no summary file, and writes none", async () => {
    const r = record();
    await reportOutcome(SKIPPED, { GITHUB_ACTIONS: "true" }, r.io);
    expect(r.logs).toContain(`::warning title=LangSmith upload skipped::${SENTENCE}`);
    expect(r.appended).toEqual([]);
  });
});

// SPEC-029 D3: the process that holds the key must not load the search code.
describe("the upload script stays away from the search code (SPEC-029 D3)", () => {
  const scriptsDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "scripts");
  const importSpecs = (src: string): string[] =>
    [...src.matchAll(/^\s*(?:import|export)\b(?!\s+type\b)[^;]*?\bfrom\s+["']([^"']+)["']/gm)].map((m) => m[1]);
  const read = (f: string): string => readFileSync(path.join(scriptsDir, f), "utf8");

  it("search-upload.ts imports neither search-weekly nor @/lib/scoring-*", () => {
    const specs = importSpecs(read("search-upload.ts"));
    expect(specs.length).toBeGreaterThan(0);
    for (const spec of specs) {
      expect(spec).not.toMatch(/search-weekly/);
      expect(spec).not.toMatch(/scoring-/);
    }
    expect(specs).toContain("./weekly-dir");
  });
  it("weekly-dir.ts has no imports at all and exports WEEKLY_DIR", () => {
    const src = read("weekly-dir.ts");
    expect(src).not.toMatch(/^\s*import\b|\brequire\(|\bimport\(/m);
    expect(src).toContain('export const WEEKLY_DIR = "../eval/weekly"');
  });
  it("search-weekly.ts re-exports the same WEEKLY_DIR", () => {
    expect(read("search-weekly.ts")).toMatch(/from "\.\/weekly-dir"/);
  });
  it("the import check can fail: it finds a search-weekly import", () => {
    expect(importSpecs('import { X } from "./search-weekly";\nimport type { T } from "@/lib/scoring-run";')).toEqual(["./search-weekly"]);
  });
});
