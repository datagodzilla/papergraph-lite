/**
 * The metric-scorer training run behind `npm run train:metric-scorer` (SPEC-033 D1, D3, D5).
 *
 * Fetches the records of the three development sets once, then for each set trains on the other two and scores
 * the held-out set (a rotation), and finally trains on all three and writes the weights the page ships. The file
 * system, the PubMed client and the clock are passed in, so the tests run on fakes with no network.
 * Exit codes:
 *   0 every rotation meets the D5 bar (precision >= 0.97, recall >= 0.75)
 *   1 a rotation missed the bar (the files and the weights are still written)
 *   2 incomplete: PubMed returned no record for a labelled PMID (files and weights are still written, as in score:metrics)
 *   3 invalid input, a test4 overlap, or PubMed unreachable (nothing is written)
 * Result files hold PMIDs, kinds, values, units, numbers, names and hashes only; no sentence or abstract text.
 */
import { createHash } from "node:crypto";

import { KINDS, paperFeatures } from "@/lib/evidence/metric-features";
import { pickMetrics, type ScorerWeights } from "@/lib/evidence/metric-scorer";
import { weightsSha256 } from "@/lib/evidence/metric-scorer-hash";
import { splitSentences } from "@/lib/evidence/sentences";
import { labelPaper, trainScorer, type TrainingPaper } from "@/lib/evidence/train-metric-scorer";
import { PubmedFormatError } from "@/lib/pubmed/parse";
import { ScoreInputError, buildMetricsResult, parseLabels, scoreMetrics, valuesEqual, type FoundMetric, type Label } from "@/lib/scoring";
import type { CliOutcome, RunDeps } from "@/lib/scoring-run";
import type { MetricKind } from "@/lib/evidence/metric-features";
import type { PubmedRecord } from "@/lib/types";

/** SPEC-033 D5: what each held-out rotation must reach. */
export const HELDOUT_BAR = { precision: 0.97, recall: 0.75 } as const;
const NAMES = ["dev1", "dev2", "dev3"] as const;

const invalid = (message: string): CliOutcome => ({ exitCode: 3, lines: [`Cannot train: ${message}`], outPath: null });
const sha256 = (text: string): string => createHash("sha256").update(text, "utf8").digest("hex");
/** 2026-12-02T15:30:45.123Z -> 2026-12-02T15-30-45Z, the same stamp score:metrics uses. */
const stamp = (d: Date): string => d.toISOString().replace(/\.\d+Z$/, "Z").replace(/:/g, "-");
const fixed = (x: number | null) => (x === null ? "n/a" : x.toFixed(3));

/** The test4 PMIDs, read only to compare IDs: the picker's `{ pmids: [...] }`, or a bare list. */
function parseTest4(text: string): Set<string> {
  let x: unknown;
  try {
    x = JSON.parse(text);
  } catch {
    throw new ScoreInputError("the test4 PMID list is not valid JSON, so the development sets cannot be checked against it");
  }
  const list = Array.isArray(x) ? x : x && typeof x === "object" ? (x as { pmids?: unknown }).pmids : null;
  if (!Array.isArray(list) || !list.every((p) => typeof p === "string")) {
    throw new ScoreInputError("the test4 PMID list must hold a list of PMIDs, so the development sets cannot be checked against it");
  }
  return new Set(list as string[]);
}

export async function runTrainMetricScorer(
  opts: { labelsPaths: [string, string, string]; test4PmidsPath: string; outDir: string; weightsPath: string },
  deps: RunDeps,
): Promise<CliOutcome> {
  // 1. Inputs, and every guard, before any fetch.
  if (opts.labelsPaths.some((p) => p.toLowerCase().includes("test4"))) {
    return invalid("a labels path names test4; the frozen test set is never used for training");
  }
  const sets: { name: (typeof NAMES)[number]; labels: Label[]; labelsSha256: string }[] = [];
  try {
    const test4Text = await deps.fs.readTextIfExists(opts.test4PmidsPath);
    if (test4Text === null) throw new ScoreInputError(`test4 PMID list not found at ${opts.test4PmidsPath}`);
    const test4 = parseTest4(test4Text);
    for (const [k, p] of opts.labelsPaths.entries()) {
      const text = await deps.fs.readTextIfExists(p);
      if (text === null) throw new ScoreInputError(`labels file not found at ${p}`);
      let json: unknown;
      try {
        json = JSON.parse(text);
      } catch {
        throw new ScoreInputError(`labels file at ${p} is not valid JSON`);
      }
      sets.push({ name: NAMES[k], labels: parseLabels(json), labelsSha256: sha256(text) });
    }
    const owner = new Map<string, string>();
    for (const s of sets) {
      for (const l of s.labels) {
        if (test4.has(l.pmid)) throw new ScoreInputError(`a development label is in the test4 list (${s.name}); nothing was fetched or written`);
        const other = owner.get(l.pmid);
        if (other) throw new ScoreInputError(`PMID ${l.pmid} is labelled in both ${other} and ${s.name}; the sets must not overlap`);
        owner.set(l.pmid, s.name);
      }
    }
  } catch (e) {
    if (e instanceof ScoreInputError) return invalid(e.message);
    throw e;
  }

  // 2. One fetch for all development PMIDs, reused by every rotation and the final fit.
  const wanted = sets.flatMap((s) => s.labels.map((l) => l.pmid));
  let records: PubmedRecord[];
  try {
    records = await deps.client.fetchRecords(wanted);
  } catch (e) {
    if (e instanceof PubmedFormatError) return invalid(e.message);
    return invalid("PubMed could not be reached, so nothing was trained or scored");
  }
  const byPmid = new Map(records.map((r) => [r.pmid, r]));
  const sentencesOf = new Map([...byPmid].map(([p, r]) => [p, splitSentences(r)]));
  const featuresOf = new Map([...sentencesOf].map(([p, s]) => [p, paperFeatures(s)]));
  const missingOf = (labels: Label[]) => labels.map((l) => l.pmid).filter((p) => !byPmid.has(p));
  const trainingPapers = (labels: Label[]): TrainingPaper[] =>
    labels.filter((l) => byPmid.has(l.pmid)).map((l) => labelPaper(l.pmid, featuresOf.get(l.pmid)!, l.metrics as { kind: MetricKind; value: number }[]));

  // 3. Three rotations: weights from the other two sets, scored on the held-out one.
  const lines: string[] = [];
  const results: { name: string; text: string }[] = [];
  let allMet = true;
  let anyMissing = false;
  for (const held of sets) {
    const others = sets.filter((s) => s !== held);
    const weights: ScorerWeights = trainScorer(others.flatMap((s) => trainingPapers(s.labels)));
    const found: FoundMetric[] = held.labels
      .filter((l) => byPmid.has(l.pmid))
      .flatMap((l) => pickMetrics(sentencesOf.get(l.pmid)!, weights).map((m) => ({ pmid: l.pmid, kind: m.kind, value: m.value, unit: m.unit })));
    const missingPmids = missingOf(held.labels);
    const score = scoreMetrics(found, held.labels);
    const met = score.precision !== null && score.recall !== null && score.precision >= HELDOUT_BAR.precision && score.recall >= HELDOUT_BAR.recall;
    const kindsFired = KINDS.filter((k) => weights.kinds[k].threshold !== null);
    const coverage = Object.fromEntries(
      KINDS.map((k) => {
        const labelled = held.labels.flatMap((l) => l.metrics.filter((m) => m.kind === k).map((m) => ({ pmid: l.pmid, value: m.value })));
        const listed = labelled.filter((m) => (featuresOf.get(m.pmid) ?? []).some((f) => valuesEqual(f.candidate.value, m.value))).length;
        return [k, { labelled: labelled.length, listedAsCandidate: listed }];
      }),
    );
    const date = deps.now().toISOString();
    results.push({
      name: held.name,
      text:
        JSON.stringify(
          {
            ...buildMetricsResult({ date, found, score, missingPmids }),
            source: "heldout",
            heldOut: held.name,
            trainedOn: others.map((s) => s.name),
            weightsSha256: weightsSha256(weights),
            labelsSha256: held.labelsSha256,
            bar: { ...HELDOUT_BAR },
            met,
            kindsFired,
            coverage,
          },
          null,
          2,
        ) + "\n",
    });
    allMet &&= met;
    anyMissing ||= missingPmids.length > 0;
    lines.push(
      `${held.name} (trained on ${others.map((s) => s.name).join(" + ")}): precision ${fixed(score.precision)}, recall ${fixed(score.recall)}, ${met ? "met" : "missed"} ` +
        `(bar ${HELDOUT_BAR.precision} / ${HELDOUT_BAR.recall}); kinds fired: ${kindsFired.length ? kindsFired.join(", ") : "none"}`,
    );
    if (missingPmids.length > 0) lines.push(`  PubMed returned no record for: ${missingPmids.join(", ")}`);
  }

  // 4. The final weights, trained on all three sets. Nothing is written before this point.
  const finalWeights = trainScorer(sets.flatMap((s) => trainingPapers(s.labels)));
  const when = stamp(deps.now());
  const outPaths = results.map((r) => `${opts.outDir}/train-metrics-heldout-${r.name}-${when}.json`);
  for (const [i, r] of results.entries()) await deps.fs.writeText(outPaths[i], r.text);
  await deps.fs.writeText(opts.weightsPath, JSON.stringify(finalWeights, null, 2) + "\n");

  const exitCode = anyMissing ? 2 : allMet ? 0 : 1;
  lines.push(`Weights sha256: ${weightsSha256(finalWeights)}`);
  lines.push(`Weights saved: ${opts.weightsPath}`);
  for (const p of outPaths) lines.push(`Saved: ${p}`);
  lines.push(exitCode === 0 ? "PASS: every rotation meets the D5 bar" : exitCode === 2 ? "INCOMPLETE: PubMed did not return every labelled PMID" : "FAIL: a rotation missed the D5 bar");
  return { exitCode, lines, outPath: opts.weightsPath };
}
