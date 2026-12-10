/**
 * Upload answer evals to LangSmith. Runs in Node on Max's Mac or in CI, never in the browser (SPEC-001 R24), and is
 * the only place that reads LANGSMITH_API_KEY. With no key it does nothing and says so. The `langsmith` package is
 * loaded only when a key is present, so tests and key-less runs never import it.
 */
import type { EvalPayload } from "@/lib/evals/payload";

export const DATASET_NAME = "papergraph-lite-questions";

/** The part of the LangSmith client used here; tests pass a fake. */
export interface LangSmithLike {
  hasDataset(args: { datasetName: string }): Promise<boolean>;
  createDataset(name: string, options?: { description?: string }): Promise<unknown>;
  createExamples(args: {
    datasetName: string;
    inputs: Record<string, unknown>[];
    outputs: Record<string, unknown>[];
    metadata: Record<string, unknown>[];
  }): Promise<unknown>;
}

export interface UploadDeps {
  /** Builds the client from the key. Default: the real `langsmith` Client. */
  makeClient?: (apiKey: string) => LangSmithLike | Promise<LangSmithLike>;
}

async function realClient(apiKey: string): Promise<LangSmithLike> {
  const { Client } = await import("langsmith");
  return new Client({ apiKey }) as unknown as LangSmithLike;
}

/**
 * Send one example per question to the dataset: the question and PMIDs as inputs, the status, claims (sentence ids
 * only, SPEC-023 D10) and scores as outputs. Creates the dataset when it is missing.
 */
export async function uploadEvals(
  payloads: EvalPayload[],
  env: Record<string, string | undefined>,
  deps: UploadDeps = {},
): Promise<"uploaded" | "skipped_no_key"> {
  const apiKey = env.LANGSMITH_API_KEY?.trim();
  if (!apiKey) return "skipped_no_key";
  const client = await (deps.makeClient ?? realClient)(apiKey);
  if (!(await client.hasDataset({ datasetName: DATASET_NAME }))) {
    await client.createDataset(DATASET_NAME, { description: "PaperGraph Lite answer evals: questions, PMIDs, answers and scores. No abstracts." });
  }
  if (payloads.length === 0) return "uploaded";
  await client.createExamples({
    datasetName: DATASET_NAME,
    inputs: payloads.map((p) => ({ questionId: p.questionId, question: p.question, pmids: p.pmids })),
    outputs: payloads.map((p) => ({ status: p.status, claims: p.claims, scores: p.scores })),
    metadata: payloads.map((p) => ({ questionId: p.questionId })),
  });
  return "uploaded";
}
