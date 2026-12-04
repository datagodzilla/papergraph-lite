/**
 * The frozen test-set picker behind `npm run pick:test-pmids` (SPEC-010 D2).
 *
 * Reads the saved search run (the app's own results for the 10 eval questions) and the PMIDs of the
 * development labels, and picks PMIDs across the questions by a fixed rule, so the list is
 * decided before anyone changes the metric rules. Round-robin to `total` PMIDs (D2a). Only PMIDs are read, printed or written. The file
 * system and the PubMed client are passed in, so the tests run on fakes with no network. Exit codes:
 *   0 written | 2 incomplete (fewer than `total` PMIDs can be kept; nothing written)
 *   3 invalid input, file already exists without --force, or PubMed unreachable (nothing written)
 */
import path from "node:path";

import { RETMAX } from "@/lib/config";
import { PubmedUnavailableError, type PubmedClient } from "@/lib/pubmed/client";
import type { CliOutcome, FsLike } from "@/lib/scoring-run";

export interface PickDeps {
  fs: FsLike;
  client: Pick<PubmedClient, "searchTerm">;
  now: () => Date;
}

/** The filter of D2, with `<pmid>` standing for the PMID being checked. Saved in the output file. */
export const PICK_FILTER =
  '<pmid>[uid] AND hasabstract AND (ratio[tiab] OR AUC[tiab] OR AUROC[tiab] OR "area under"[tiab] OR "C statistic"[tiab] OR "C-index"[tiab] OR "follow-up"[tiab])';
const FILTER_TAIL = PICK_FILTER.slice(PICK_FILTER.indexOf(" AND hasabstract"));
/** PMIDs checked per esearch. Same result as one at a time; kinder to NCBI. Never above RETMAX, which caps a reply. */
export const PICK_BATCH = Math.min(20, RETMAX);

class PickInputError extends Error {}

const invalid = (message: string): CliOutcome => ({ exitCode: 3, lines: [`Cannot pick: ${message}`], outPath: null });
const isObject = (x: unknown): x is Record<string, unknown> => typeof x === "object" && x !== null && !Array.isArray(x);
const isPmid = (x: unknown): x is string => typeof x === "string" && /^\d+$/.test(x);

async function readJson(fs: FsLike, file: string, what: string): Promise<unknown> {
  const text = await fs.readTextIfExists(file);
  if (text === null) throw new PickInputError(`${what} not found at ${file}`);
  try {
    return JSON.parse(text);
  } catch {
    throw new PickInputError(`${what} at ${file} is not valid JSON`);
  }
}

/** The runs of a saved search, as { questionId, pmids } sorted by questionId. Status is not used. */
function parseRuns(x: unknown): { questionId: string; pmids: string[] }[] {
  if (!isObject(x) || !Array.isArray(x.runs) || x.runs.length === 0) {
    throw new PickInputError("the saved search file must hold a list of runs");
  }
  const seen = new Set<string>();
  const runs = x.runs.map((r, i) => {
    if (!isObject(r) || typeof r.questionId !== "string" || !r.questionId || !Array.isArray(r.pmids) || !r.pmids.every(isPmid)) {
      throw new PickInputError(`saved search run ${i + 1} is not { questionId, pmids } with PMIDs as digits`);
    }
    if (seen.has(r.questionId)) throw new PickInputError(`${r.questionId} appears twice in the saved search file`);
    seen.add(r.questionId);
    return { questionId: r.questionId, pmids: r.pmids as string[] };
  });
  return runs.sort((a, b) => (a.questionId < b.questionId ? -1 : a.questionId > b.questionId ? 1 : 0));
}

/** Only the `pmid` of each development label. Nothing else is kept. */
function parseDevPmids(x: unknown): Set<string> {
  if (!Array.isArray(x)) throw new PickInputError("the development labels file must be a list of { pmid, ... }");
  const out = new Set<string>();
  x.forEach((e, i) => {
    if (!isObject(e) || !isPmid(e.pmid)) throw new PickInputError(`development label ${i + 1} has no pmid written as digits`);
    out.add(e.pmid);
  });
  return out;
}

/** The PMIDs of an earlier frozen list (the picker's own output shape). Only the top-level `pmids` array is read. */
function parseExcludePmids(x: unknown, file: string): string[] {
  if (!isObject(x) || !Array.isArray(x.pmids) || !x.pmids.every(isPmid)) {
    throw new PickInputError(`exclude file ${file} must hold a "pmids" list of PMIDs written as digits`);
  }
  return x.pmids as string[];
}

/** Which of `ids` PubMed returns for the D2 filter. One esearch for the whole batch. */
async function passFilter(client: PickDeps["client"], ids: string[]): Promise<Set<string>> {
  const term = `(${ids.map((id) => `${id}[uid]`).join(" OR ")})${FILTER_TAIL}`;
  return new Set(await client.searchTerm(term));
}

/** One question's list, walked in saved order; PMIDs are checked against PubMed lazily, a batch at a time. */
class Walker {
  private pos = 0;
  private checked = 0;
  private readonly verdict = new Map<string, boolean>();

  constructor(
    readonly id: string,
    private readonly candidates: string[],
    private readonly client: PickDeps["client"],
    private readonly picked: Set<string>,
  ) {}

  /** The next PMID in saved order that is not yet picked and passes the filter, or null when none is left. */
  async next(): Promise<string | null> {
    while (this.pos < this.candidates.length) {
      const pmid = this.candidates[this.pos++];
      if (this.picked.has(pmid)) continue;
      if (this.pos > this.checked) await this.checkBatch(this.pos - 1);
      if (this.verdict.get(pmid)) return pmid;
    }
    return null;
  }

  private async checkBatch(from: number): Promise<void> {
    const batch = this.candidates.slice(from, from + PICK_BATCH).filter((p) => !this.picked.has(p));
    const passed = await passFilter(this.client, batch);
    for (const p of batch) this.verdict.set(p, passed.has(p));
    this.checked = from + PICK_BATCH;
  }
}

export async function runPickTestPmids(
  opts: { searchPath: string; devLabelsPath: string; outPath: string; total: number; force: boolean; excludePmidsPaths: string[] },
  deps: PickDeps,
): Promise<CliOutcome> {
  if (!Number.isInteger(opts.total) || opts.total < 1) return invalid("--total must be a whole number of 1 or more");
  let runs: ReturnType<typeof parseRuns>;
  let dev: Set<string>;
  const excludes: { file: string; pmids: string[] }[] = [];
  try {
    if (!opts.force && (await deps.fs.readTextIfExists(opts.outPath)) !== null) {
      throw new PickInputError(`${opts.outPath} already exists; a frozen list is not replaced unless --force is given`);
    }
    runs = parseRuns(await readJson(deps.fs, opts.searchPath, "saved search file"));
    dev = parseDevPmids(await readJson(deps.fs, opts.devLabelsPath, "development labels file"));
    for (const file of opts.excludePmidsPaths) {
      excludes.push({ file: path.basename(file), pmids: parseExcludePmids(await readJson(deps.fs, file, "exclude file"), file) });
    }
  } catch (e) {
    if (e instanceof PickInputError) return invalid(e.message);
    throw e;
  }

  // Earlier frozen lists are skipped like development labels: filtered before the walk (SPEC-011 D6).
  for (const e of excludes) for (const p of e.pmids) dev.add(p);

  // Round-robin (D2a): one PMID per question per round, in question order, until `total` are kept.
  const picked = new Set<string>();
  const order: string[] = [];
  const questions = runs.map((r) => ({ id: r.questionId, pmids: [] as string[] }));
  const walkers = runs.map(
    (r) =>
      new Walker(
        r.questionId,
        r.pmids.filter((p, i) => !dev.has(p) && r.pmids.indexOf(p) === i),
        deps.client,
        picked,
      ),
  );
  try {
    let progress = true;
    while (order.length < opts.total && progress) {
      progress = false;
      for (let i = 0; i < walkers.length && order.length < opts.total; i++) {
        const pmid = await walkers[i].next();
        if (pmid === null) continue; // nothing left for this question: passed over
        picked.add(pmid);
        order.push(pmid);
        questions[i].pmids.push(pmid);
        progress = true;
      }
    }
  } catch (e) {
    // The class only: nothing from PubMed's reply is printed.
    if (e instanceof PubmedUnavailableError) return invalid("PubMed could not be reached or gave an answer that cannot be used; nothing was written.");
    throw e;
  }

  if (order.length < opts.total) {
    return {
      exitCode: 2,
      lines: [`INCOMPLETE: only ${order.length} of ${opts.total} PMIDs pass the filter across all questions.`, "Nothing was written."],
      outPath: null,
    };
  }

  const result = { source: path.basename(opts.searchPath), query: PICK_FILTER, order: "round-robin", total: opts.total, questions, pmids: order };
  const excluded = excludes.map((e) => ({ file: e.file, count: e.pmids.length }));
  const output = excludes.length > 0 ? { ...result, excluded } : result;
  await deps.fs.writeText(opts.outPath, JSON.stringify(output, null, 2) + "\n");
  return {
    exitCode: 0,
    lines: [
      ...questions.map((q) => `${q.id}: ${q.pmids.length} PMIDs (${q.pmids.join(", ")})`),
      ...excluded.map((e) => `Skipped ${e.count} PMIDs from ${e.file}.`),
      `Picked ${order.length} PMIDs round-robin from ${result.source}.`,
      `Saved: ${opts.outPath}`,
    ],
    outPath: opts.outPath,
  };
}
