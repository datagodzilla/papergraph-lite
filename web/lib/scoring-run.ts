/**
 * The two M1 scoring runs behind `npm run score:search` and `npm run score:metrics` (SPEC-001 §6).
 *
 * Each run reads Max's gold files, asks PubMed through the app's own client, scores, prints the score
 * next to the threshold, and saves a result file. The file system, the PubMed client and the clock are
 * passed in, so the tests run on fakes with no network. Exit codes:
 *   0 pass | 1 threshold missed | 2 incomplete (unrated papers, too few questions or abstracts, missing PMIDs)
 *   3 invalid input, or an internal error (nothing is scored, no file is written)
 * A PubMed outage during score:search is a failed search (saved, exit 1); during score:metrics it exits 3.
 */
import { createHash } from "node:crypto";
import path from "node:path";

import { extractMetrics } from "@/lib/evidence/metrics";
import { splitSentences } from "@/lib/evidence/sentences";
import { runSearch } from "@/lib/graph";
import { PubmedFormatError, parsePubmed } from "@/lib/pubmed/parse";
import type { PubmedClient } from "@/lib/pubmed/client";
import {
  METRICS_THRESHOLD,
  SEARCH_THRESHOLD,
  ScoreInputError,
  buildMetricsResult,
  buildSearchResult,
  fingerprintQuestions,
  parseLabels,
  parseQuestions,
  parseRatings,
  parseSavedSearch,
  type QuestionSet,
  scoreMetrics,
  scoreSearch,
  type FoundMetric,
  type SearchRun,
} from "@/lib/scoring";
import type { PubmedRecord } from "@/lib/types";

export interface FsLike {
  /** The file's text, or null when it does not exist. */
  readTextIfExists(path: string): Promise<string | null>;
  /** Write the file, creating its folder. */
  writeText(path: string, text: string): Promise<void>;
}
export interface RunDeps {
  fs: FsLike;
  client: Pick<PubmedClient, "search" | "fetchRecords">;
  now: () => Date;
}
export interface CliOutcome {
  exitCode: 0 | 1 | 2 | 3;
  lines: string[];
  outPath: string | null;
}

const invalid = (message: string): CliOutcome => ({ exitCode: 3, lines: [`Cannot score: ${message}`], outPath: null });

/** The file's text and its parsed JSON; `text` is null for an optional file that does not exist. */
async function readJsonText(fs: FsLike, path: string, what: string, optional = false): Promise<{ value: unknown; text: string | null }> {
  const text = await fs.readTextIfExists(path);
  if (text === null) {
    if (optional) return { value: [], text: null };
    throw new ScoreInputError(`${what} not found at ${path}`);
  }
  try {
    return { value: JSON.parse(text), text };
  } catch {
    throw new ScoreInputError(`${what} at ${path} is not valid JSON`);
  }
}

async function readJson(fs: FsLike, path: string, what: string, optional = false): Promise<unknown> {
  return (await readJsonText(fs, path, what, optional)).value;
}

/** SPEC-011 D7: sha256 (hex) of a file's content as read, so a gate run can show which inputs it used. */
const sha256 = (text: string): string => createHash("sha256").update(text, "utf8").digest("hex");

/** 2026-12-02T15:30:45.123Z -> 2026-12-02T15-30-45Z, safe in a file name. */
function stamp(d: Date): string {
  return d.toISOString().replace(/\.\d+Z$/, "Z").replace(/:/g, "-");
}

const fixed = (x: number | null) => (x === null ? "n/a" : x.toFixed(3));

export async function runSearchScoring(
  opts: { questionsPath: string; relevancePath: string; from?: string; outDir: string },
  deps: RunDeps,
): Promise<CliOutcome> {
  let runs: SearchRun[];
  let questionSet: QuestionSet;
  let ratings;
  try {
    ratings = parseRatings(await readJson(deps.fs, opts.relevancePath, "relevance file", true));
    const questions = parseQuestions(await readJson(deps.fs, opts.questionsPath, "questions file"));
    questionSet = fingerprintQuestions(questions);
    if (opts.from) {
      const saved = parseSavedSearch(await readJson(deps.fs, opts.from, "saved results file"));
      // Step 5 replaces a failed set with new questions that reuse Q01 to Q10: refuse ratings of the old set.
      const same =
        saved.questionSet.fingerprint === questionSet.fingerprint &&
        saved.questionSet.ids.join(",") === questionSet.ids.join(",");
      if (!same) {
        throw new ScoreInputError(
          "the saved run was made for a different question set than the current questions file; run score:search again and rate its papers in a fresh relevance file",
        );
      }
      runs = saved.runs;
    } else {
      runs = [];
      for (const q of questions) {
        // Only what runSearch returns counts: an ok, a stop, or a PubMed failure (a failed search).
        // Anything thrown is a bug in our code: it propagates, nothing is saved, and the script exits 3.
        const outcome = await runSearch({ question: q.question }, { client: deps.client });
        if (outcome.status === "ok") {
          runs.push({ questionId: q.id, status: "ok", query: outcome.search.query, pmids: outcome.articles.map((a) => a.record.pmid) });
        } else {
          runs.push({ questionId: q.id, status: outcome.status === "stopped" ? "stopped" : "error", query: "", pmids: [] });
        }
      }
    }
  } catch (e) {
    if (e instanceof ScoreInputError) return invalid(e.message);
    throw e;
  }

  let score;
  try {
    score = scoreSearch(runs, ratings);
  } catch (e) {
    if (e instanceof ScoreInputError) return invalid(e.message);
    throw e;
  }
  // A re-score has its own name, so it never overwrites the run it re-scores, even within one second.
  const outPath = `${opts.outDir}/score-search-${stamp(deps.now())}${opts.from ? "-rescore" : ""}.json`;
  await deps.fs.writeText(
    outPath,
    JSON.stringify(buildSearchResult({ date: deps.now().toISOString(), source: opts.from ? path.basename(opts.from) : null, questionSet, runs, score }), null, 2) + "\n",
  );

  const t = SEARCH_THRESHOLD;
  const lines = [
    `Search: ${score.returned} of ${score.total} questions returned results (${score.failed} stopped or failed).`,
    `Search: ${score.hitAt5} of ${score.total} questions have a relevant paper (rated 1 or 2) in the top ${t.top}.`,
    `Threshold (SPEC-001 §6): all ${t.questions} questions return results and at least ${t.hits} have a relevant paper in the top ${t.top}.`,
  ];
  if (score.unrated.length > 0) {
    lines.push(`Unrated top-${t.top} papers (add { "questionId", "pmid", "rating" } rows to ${opts.relevancePath}, then re-run with --from ${opts.from ?? outPath}):`);
    for (const u of score.unrated) lines.push(`  ${u.questionId} ${u.pmid}`);
  }
  const exitCode = score.pass ? 0 : !score.complete || score.total < t.questions ? 2 : 1;
  lines.push(score.pass ? "PASS" : `${exitCode === 2 ? "INCOMPLETE" : "FAIL"}: ${score.reasons.join("; ")}`);
  lines.push(`Saved: ${outPath}`);
  return { exitCode, lines, outPath };
}

/** The values the app would show for these records, for the labelled PMIDs. */
function foundFrom(records: PubmedRecord[]): FoundMetric[] {
  return records.flatMap((record) =>
    extractMetrics(splitSentences(record)).map((m) => ({ pmid: record.pmid, kind: m.kind, value: m.value, unit: m.unit })),
  );
}

const KINDS = ["auc", "or", "hr", "rr", "n", "follow_up"];
const UNITS = [null, "days", "months", "years"];
const DROP_REASONS = ["unknown_id", "contradicted", "auc_range", "ratio_range", "n_not_whole", "follow_up_no_unit"];

/** What a live metric run found (SPEC-031 D7): the values the browser model labelled, plus how the run went. */
interface FoundFile {
  found: FoundMetric[];
  missingPmids: string[];
  modelId: string;
  adapter: string | null;
  promptSha256: string;
  callMs: number[];
  statuses: Record<string, number>;
  dropped: Record<string, number>;
}

const isRecord = (x: unknown): x is Record<string, unknown> => typeof x === "object" && x !== null && !Array.isArray(x);
const isCounts = (x: unknown, keys?: string[]): x is Record<string, number> =>
  isRecord(x) && Object.values(x).every((n) => typeof n === "number" && Number.isInteger(n) && n >= 0) && (keys ? keys.every((k) => k in x) : true);

/** Checks a found file's shape, and copies it field by field so no other field (text, say) can ride along. */
function parseFound(raw: unknown): FoundFile {
  const bad = (what: string): never => {
    throw new ScoreInputError(`found file is not a metric run: ${what}`);
  };
  if (!isRecord(raw)) return bad("not an object");
  const { found, missingPmids, modelId, adapter, promptSha256, callMs, statuses, dropped } = raw;
  if (!Array.isArray(found)) return bad("found is not a list");
  const values = found.map((f): FoundMetric => {
    if (!isRecord(f) || typeof f.pmid !== "string" || f.pmid === "") return bad("a found value has no PMID");
    if (typeof f.kind !== "string" || !KINDS.includes(f.kind)) return bad("a found value has an unknown kind");
    if (typeof f.value !== "number" || !Number.isFinite(f.value)) return bad("a found value is not a number");
    if (!UNITS.includes(f.unit as string | null)) return bad("a found value has an unknown unit");
    return { pmid: f.pmid, kind: f.kind, value: f.value, unit: f.unit as string | null };
  });
  if (!Array.isArray(missingPmids) || !missingPmids.every((p) => typeof p === "string")) return bad("missingPmids is not a list of PMIDs");
  if (typeof modelId !== "string" || modelId === "") return bad("no modelId");
  if (adapter !== null && typeof adapter !== "string") return bad("adapter is neither text nor null");
  if (typeof promptSha256 !== "string" || !/^[0-9a-f]{64}$/.test(promptSha256)) return bad("promptSha256 is not a sha256");
  if (!Array.isArray(callMs) || !callMs.every((n) => typeof n === "number" && Number.isFinite(n))) return bad("callMs is not a list of numbers");
  if (!isCounts(statuses)) return bad("statuses is not a count by status");
  if (!isCounts(dropped, DROP_REASONS)) return bad("dropped is not a count by reason");
  return {
    found: values,
    missingPmids: [...(missingPmids as string[])],
    modelId,
    adapter: adapter as string | null,
    promptSha256,
    callMs: [...(callMs as number[])],
    statuses: { ...statuses },
    dropped: Object.fromEntries(DROP_REASONS.map((k) => [k, dropped[k]])),
  };
}

export async function runMetricsScoring(
  opts: { labelsPath: string; outDir: string; recordsXmlPath?: string; pmidsPath?: string; foundPath?: string },
  deps: RunDeps,
): Promise<CliOutcome> {
  let labels;
  let labelsSha256 = "";
  let pmidsSha256: string | null = null;
  try {
    const read = await readJsonText(deps.fs, opts.labelsPath, "labels file");
    labelsSha256 = sha256(read.text ?? "");
    labels = parseLabels(read.value);
    if (opts.pmidsPath) {
      const pmids = await deps.fs.readTextIfExists(opts.pmidsPath);
      if (pmids === null) throw new ScoreInputError(`PMID list not found at ${opts.pmidsPath}`);
      pmidsSha256 = sha256(pmids);
    }
  } catch (e) {
    if (e instanceof ScoreInputError) return invalid(e.message);
    throw e;
  }
  const wanted = labels.map((l) => l.pmid);

  // SPEC-031 D7: with --found, the values come from a live metric run's file; nothing is fetched or extracted.
  let foundRun: FoundFile | null = null;
  let foundSha256: string | null = null;
  if (opts.foundPath) {
    if (opts.recordsXmlPath) return invalid("--found and --records-xml both say where the values come from; give one");
    try {
      const read = await readJsonText(deps.fs, opts.foundPath, "found file");
      foundSha256 = sha256(read.text ?? "");
      foundRun = parseFound(read.value);
    } catch (e) {
      if (e instanceof ScoreInputError) return invalid(e.message);
      throw e;
    }
  }

  let records: PubmedRecord[] = [];
  try {
    if (foundRun) {
      // no records: the file holds the found values and the PMIDs PubMed did not return
    } else if (opts.recordsXmlPath) {
      const xml = await deps.fs.readTextIfExists(opts.recordsXmlPath);
      if (xml === null) return invalid(`records file not found at ${opts.recordsXmlPath}`);
      records = parsePubmed(xml);
    } else {
      records = await deps.client.fetchRecords(wanted);
    }
  } catch (e) {
    if (e instanceof PubmedFormatError) return invalid(e.message);
    return invalid("PubMed could not be reached, so nothing was scored");
  }
  const labelled = new Set(wanted);
  const have = new Set(records.map((r) => r.pmid));
  const missingPmids = foundRun ? foundRun.missingPmids : wanted.filter((p) => !have.has(p));
  const found = foundRun ? foundRun.found : foundFrom(records.filter((r) => labelled.has(r.pmid)));
  const score = scoreMetrics(found, labels);
  const provenance = foundRun
    ? {
        source: "model",
        modelId: foundRun.modelId,
        adapter: foundRun.adapter,
        promptSha256: foundRun.promptSha256,
        callMs: foundRun.callMs,
        statuses: foundRun.statuses,
        dropped: foundRun.dropped,
        foundSha256,
      }
    : {}; // the rule baseline's file keeps the fields it always had (tests/evals/metrics-switch.test.ts pins them)

  const outPath = `${opts.outDir}/score-metrics-${stamp(deps.now())}.json`;
  await deps.fs.writeText(
    outPath,
    JSON.stringify({ ...buildMetricsResult({ date: deps.now().toISOString(), found, score, missingPmids }), ...provenance, labelsSha256, pmidsSha256 }, null, 2) + "\n",
  );

  const [pn, pd] = METRICS_THRESHOLD.precision;
  const [rn, rd] = METRICS_THRESHOLD.recall;
  const lines = [
    `Metrics: ${score.papers} labelled abstracts, ${score.labelled} labelled values, ${score.found} values shown.`,
    `Precision (shown values that are correct): ${fixed(score.precision)} (${score.correct} of ${score.found}).`,
    `Recall (labelled values found): ${fixed(score.recall)} (${score.correct} of ${score.labelled}).`,
    `Label file sha256: ${labelsSha256}`,
    pmidsSha256 === null ? "PMID list: none given" : `PMID list sha256: ${pmidsSha256}`,
    ...(foundRun ? [`Values from the browser model ${foundRun.modelId} (found file sha256: ${foundSha256}).`] : []),
    `Threshold (SPEC-001 §6): on ${METRICS_THRESHOLD.abstracts} abstracts, precision at least ${pn / pd} and recall at least ${rn / rd}.`,
  ];
  if (foundRun) lines.push(`Labels dropped by the checks: ${Object.entries(foundRun.dropped).map(([k, n]) => `${k} ${n}`).join(", ")}.`);
  if (missingPmids.length > 0) lines.push(`PubMed returned no record for: ${missingPmids.join(", ")}`);
  for (const w of score.wrongShown) lines.push(`  wrong value shown: ${w.pmid} ${w.kind} ${w.value}${w.unit ? " " + w.unit : ""}`);
  for (const m of score.missed) {
    for (const v of m.metrics) lines.push(`  labelled value not found: ${m.pmid} ${v.kind} ${v.value}${v.unit ? " " + v.unit : ""}`);
  }
  const incomplete = !score.complete || missingPmids.length > 0;
  const exitCode = score.pass && !incomplete ? 0 : incomplete ? 2 : 1;
  const reasons = missingPmids.length > 0 ? [...score.reasons, `${missingPmids.length} labelled PMIDs were not returned by PubMed`] : score.reasons;
  lines.push(exitCode === 0 ? "PASS" : `${exitCode === 2 ? "INCOMPLETE" : "FAIL"}: ${reasons.join("; ")}`);
  lines.push(`Saved: ${outPath}`);
  return { exitCode, lines, outPath };
}
