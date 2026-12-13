// T-023, SPEC-001 AC14 (R24): eval uploads hold no abstracts, and a missing LangSmith key skips the upload safely.
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";

import type { AnswerOutcome } from "@/lib/graph";
import { buildEvalPayload, type EvalPayload } from "@/lib/evals/payload";
import { DATASET_NAME, uploadEvals, type LangSmithLike } from "../../scripts/eval-upload";

const SECRET_SENTENCE = "Zebra-gate cohort mortality fell sharply in 4410 synthetic patients.";
const timings = [] as AnswerOutcome["timings"];

const answered: AnswerOutcome = {
  status: "answered",
  findings: { quotes: [], groups: [] },
  timings,
  droppedClaims: 0,
  claims: [
    {
      // SPEC-023 D2: a shown claim is the quoted sentence itself, so its text is abstract text.
      text: SECRET_SENTENCE,
      citations: [
        { id: "90000001:2", pmid: "90000001", section: "RESULTS", text: SECRET_SENTENCE },
        { id: "90000002:1", pmid: "90000002", section: null, text: "Another synthetic sentence about quokkas." },
      ],
    },
  ],
};

function run(outcome: AnswerOutcome) {
  return { questionId: "Q01", question: "Synthetic question?", pmids: ["90000001", "90000002"], outcome };
}

describe("buildEvalPayload (AC14)", () => {
  // SPEC-023 D10 (AC8): a quote is abstract text, so a claim is sent as its sentence ids only.
  it("keeps the question, PMIDs and sentence ids, and no claim or sentence text", () => {
    const p = buildEvalPayload(run(answered));
    expect(p).toEqual({
      questionId: "Q01",
      question: "Synthetic question?",
      pmids: ["90000001", "90000002"],
      status: "answered",
      claims: [{ sentenceIds: ["90000001:2", "90000002:1"] }],
      scores: { citesOwnResults: true, answered: true },
    });
    const json = JSON.stringify(p);
    expect(json).not.toContain(SECRET_SENTENCE);
    expect(json).not.toContain("quokkas");
    expect(json).not.toMatch(/abstract/i);
  });

  it("citesOwnResults is false when a cited id is malformed or its PMID is not in the results", () => {
    const withIds = (ids: string[]): AnswerOutcome => ({
      status: "answered",
      findings: { quotes: [], groups: [] },
      timings,
      droppedClaims: 0,
      claims: [{ text: "A claim.", citations: ids.map((id) => ({ id, pmid: id.split(":")[0] ?? "", section: null, text: "" })) }],
    });
    expect(buildEvalPayload(run(withIds(["90000001:1"]))).scores).toEqual({ citesOwnResults: true, answered: true });
    expect(buildEvalPayload(run(withIds(["99999999:1"]))).scores).toEqual({ citesOwnResults: false, answered: true });
    expect(buildEvalPayload(run(withIds(["90000001-1"]))).scores.citesOwnResults).toBe(false);
    expect(buildEvalPayload(run(withIds(["90000001:0"]))).scores.citesOwnResults).toBe(false);
    expect(buildEvalPayload(run(withIds([]))).scores.citesOwnResults).toBe(false);
  });

  it("records each other outcome with a fixed status and no claims", () => {
    const cases: [AnswerOutcome, string, boolean][] = [
      [{ status: "not_enough_evidence", timings }, "not_enough_evidence", false],
      [{ status: "held_back", check: "relevance", timings }, "held_back:relevance", false],
      [{ status: "model_error", code: "timeout", timings }, "model_error:timeout", false],
    ];
    for (const [outcome, status] of cases) {
      const p = buildEvalPayload(run(outcome));
      expect(p.status).toBe(status);
      expect(p.claims).toEqual([]);
      expect(p.scores).toEqual({ citesOwnResults: false, answered: false });
    }
  });
});

const payloads: EvalPayload[] = [buildEvalPayload(run(answered))];

function fakeClient(datasetExists = false) {
  return {
    hasDataset: vi.fn(async () => datasetExists),
    createDataset: vi.fn(async () => ({})),
    createExamples: vi.fn(async (args: Parameters<LangSmithLike["createExamples"]>[0]) => args.inputs),
  } satisfies LangSmithLike;
}

describe("uploadEvals (AC14)", () => {
  it("with no key set: returns skipped_no_key and builds no client", async () => {
    const makeClient = vi.fn();
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    for (const env of [{}, { LANGSMITH_API_KEY: "" }, { LANGSMITH_API_KEY: "   " }]) {
      expect(await uploadEvals(payloads, env, { makeClient })).toBe("skipped_no_key");
    }
    expect(makeClient).not.toHaveBeenCalled();
    expect(fetchSpy).not.toHaveBeenCalled();
    fetchSpy.mockRestore();
  });

  it("with a key set: writes to dataset papergraph-lite-questions through the injected client", async () => {
    const client = fakeClient();
    const makeClient = vi.fn(() => client);
    const result = await uploadEvals(payloads, { LANGSMITH_API_KEY: "test-not-a-real-key" }, { makeClient });
    expect(result).toBe("uploaded");
    expect(DATASET_NAME).toBe("papergraph-lite-questions");
    expect(makeClient).toHaveBeenCalledWith("test-not-a-real-key");
    expect(client.createDataset).toHaveBeenCalledWith("papergraph-lite-questions", expect.anything());
    const arg = client.createExamples.mock.calls[0]![0];
    expect(arg.datasetName).toBe("papergraph-lite-questions");
    expect(arg.inputs).toEqual([{ questionId: "Q01", question: "Synthetic question?", pmids: ["90000001", "90000002"] }]);
    expect(JSON.stringify(arg)).not.toContain(SECRET_SENTENCE);
  });

  it("does not create the dataset again when it exists", async () => {
    const client = fakeClient(true);
    await uploadEvals(payloads, { LANGSMITH_API_KEY: "k" }, { makeClient: () => client });
    expect(client.createDataset).not.toHaveBeenCalled();
    expect(client.createExamples).toHaveBeenCalledTimes(1);
  });

  it("sends nothing when there are no payloads", async () => {
    const client = fakeClient();
    expect(await uploadEvals([], { LANGSMITH_API_KEY: "k" }, { makeClient: () => client })).toBe("uploaded");
    expect(client.createExamples).not.toHaveBeenCalled();
  });
});

/** Every file under `dir` (relative to web/) whose text names langsmith or reads a LANGSMITH_ variable. */
function langsmithMentions(webRoot: string, dirs: string[]): string[] {
  const hits: string[] = [];
  for (const dir of dirs) {
    const abs = path.join(webRoot, dir);
    for (const rel of readdirSync(abs, { recursive: true, encoding: "utf8" })) {
      const file = path.join(abs, rel);
      if (!/\.(ts|tsx|mts|mjs|js|json|css)$/.test(rel)) continue;
      if (/langsmith|LANGSMITH_/i.test(readFileSync(file, "utf8"))) hits.push(path.join(dir, rel));
    }
  }
  return hits.sort();
}

describe("the site never talks to LangSmith (R24)", () => {
  it("the scan finds a bad file (proves the scan can fail)", () => {
    const root = mkdtempSync(path.join(os.tmpdir(), "ls-scan-"));
    mkdirSync(path.join(root, "lib"));
    writeFileSync(path.join(root, "lib", "bad.ts"), 'import { Client } from "langsmith";\n');
    writeFileSync(path.join(root, "lib", "bad2.ts"), "const k = process.env.LANGSMITH_API_KEY;\n");
    writeFileSync(path.join(root, "lib", "good.ts"), "export const x = 1;\n");
    expect(langsmithMentions(root, ["lib"])).toEqual(["lib/bad.ts", "lib/bad2.ts"]);
  });

  it("no file under web/lib or web/components mentions langsmith or LANGSMITH_", () => {
    expect(langsmithMentions(path.resolve(__dirname, "..", ".."), ["lib", "components"])).toEqual([]);
  });
});
