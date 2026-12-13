// M3 Task 4 (SPEC-025 D3, D5, D7): pure helpers for the MedCPT copy check and live ranking run. Synthetic data only;
// nothing here opens a browser or the network.
import { readFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";

import { ORDER_LABEL } from "@/components/results/rank-switch";
import { ALLOWED_ORIGINS, EVAL_RANK_TIMEOUT_S } from "@/lib/config";
import type { RankOrder } from "@/lib/rank/medcpt";
import {
  buildRankRun,
  copyCheckQuery,
  orderFromLabel,
  orderByScore,
  assertSafeProfileDir,
  medcptProfileDir,
  originsOffList,
  outsideOrigins,
  parseReference,
  rankRunFileName,
  rankWaitMs,
  runRecord,
  type PairsFile,
} from "../../e2e/medcpt-live/record";

const pairs = JSON.parse(readFileSync(path.resolve(__dirname, "..", "..", "..", "eval", "medcpt_pairs.json"), "utf8")) as PairsFile;
const REV = pairs.model.revision;
const allIds = pairs.queries.flatMap((q) => q.passages.map((p) => p.id));

/** A reference whose scores rank each query's passages a, b, c, d, e (a highest). */
function reference(overrides: Record<string, number> = {}) {
  const scores: Record<string, number> = {};
  for (const id of allIds) scores[id] = 10 - "abcde".indexOf(id.slice(-1));
  return { spec: "SPEC-025 D7", model: { repo: "ncbi/MedCPT-Cross-Encoder", revision: REV }, generatedAt: "2026-12-12T00:00:00Z", versions: { torch: "x", transformers: "y" }, scores: { ...scores, ...overrides } };
}

describe("orderByScore (SPEC-025 D5)", () => {
  it("sorts by score, highest first", () => {
    expect(orderByScore(["a", "b", "c"], [0.1, 3, -2])).toEqual(["b", "a", "c"]);
  });
  it("rounds to 4 decimals, and equal rounded scores keep the input order", () => {
    expect(orderByScore(["a", "b", "c"], [1.00001, 1.00004, 2])).toEqual(["c", "a", "b"]);
    expect(orderByScore(["a", "b"], [1.0, 1.00006])).toEqual(["b", "a"]);
  });
  it("throws on a wrong score count or a non-finite score", () => {
    expect(() => orderByScore(["a", "b"], [1])).toThrow(/count/);
    expect(() => orderByScore(["a", "b"], [1, Number.NaN])).toThrow(/finite/);
  });
});

describe("parseReference", () => {
  it("accepts a reference that scores all 20 passages at the pairs file's revision", () => {
    expect(parseReference(reference(), pairs).scores["M1-a"]).toBe(10);
  });
  it("rejects a missing passage, a non-number score, or another revision", () => {
    const missing = reference();
    delete (missing.scores as Record<string, number>)["M4-e"];
    expect(() => parseReference(missing, pairs)).toThrow(/M4-e/);
    expect(() => parseReference({ ...reference(), scores: { ...reference().scores, "M2-b": "high" } }, pairs)).toThrow(/M2-b/);
    expect(() => parseReference({ ...reference(), model: { repo: "ncbi/MedCPT-Cross-Encoder", revision: "0".repeat(40) } }, pairs)).toThrow(/revision/);
    expect(() => parseReference(null, pairs)).toThrow();
  });
});

describe("copyCheckQuery (SPEC-025 D7: same order for each query)", () => {
  const ref = parseReference(reference(), pairs);
  const m1 = pairs.queries[0];
  // The browser's scores, in the pairs file's passage order.
  const browserScores = (orderLetters: string) => m1.passages.map((p) => 10 - orderLetters.indexOf(p.id.slice(-1)));
  it("passes when the browser puts the 5 passages in the reference order", () => {
    const r = copyCheckQuery(m1, ref, browserScores("abcde"));
    expect(r).toEqual({ queryId: "M1", same: true, referenceOrder: ["M1-a", "M1-b", "M1-c", "M1-d", "M1-e"], browserOrder: ["M1-a", "M1-b", "M1-c", "M1-d", "M1-e"] });
  });
  it("fails when any two passages swap", () => {
    const r = copyCheckQuery(m1, ref, browserScores("abced"));
    expect(r.same).toBe(false);
    expect(r.browserOrder).toEqual(["M1-a", "M1-b", "M1-c", "M1-e", "M1-d"]);
  });
  it("fails, rather than throws, on a bad browser score list", () => {
    expect(copyCheckQuery(m1, ref, [1, 2]).same).toBe(false);
    expect(copyCheckQuery(m1, ref, [1, 2, 3, 4, Number.NaN]).same).toBe(false);
  });
});

describe("outsideOrigins (SPEC-025 D3)", () => {
  it("keeps unique http(s) origins other than the site's, sorted", () => {
    const urls = [
      "http://127.0.0.1:47832/papergraph-lite/",
      "https://huggingface.co/x/resolve/abc/onnx/model_quantized.onnx",
      "https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi?term=q",
      "https://huggingface.co/x/resolve/abc/config.json",
      "blob:http://127.0.0.1:47832/1234",
      "data:application/octet-stream;base64,AAAA",
      "not a url",
    ];
    expect(outsideOrigins(urls, "http://127.0.0.1:47832")).toEqual(["https://eutils.ncbi.nlm.nih.gov", "https://huggingface.co"]);
  });
});

describe("runRecord", () => {
  const top = ["101", "102", "103"];
  it("keeps MedCPT's order when it is a reordering of PubMed's top papers", () => {
    expect(runRecord({ questionId: "Q01", query: "q", searchedAt: "t", pubmedTop: top, shown: ["103", "101", "102", "104"], order: "medcpt", rankMs: 812 })).toEqual({
      questionId: "Q01", status: "ok", query: "q", searchedAt: "t", pubmedTop: top, medcptOrder: ["103", "101", "102"], rankMs: 812,
    });
  });
  it("records a fallback with no MedCPT order and no time", () => {
    expect(runRecord({ questionId: "Q02", query: "q", searchedAt: "t", pubmedTop: top, shown: top, order: "pubmed-fallback", rankMs: null })).toMatchObject({ status: "fallback", medcptOrder: [], rankMs: null });
  });
  it("calls an order that drops or invents a top paper malformed", () => {
    expect(runRecord({ questionId: "Q03", query: "q", searchedAt: "t", pubmedTop: top, shown: ["103", "101"], order: "medcpt", rankMs: 5 }).status).toBe("malformed");
  });
});

describe("the rank-run file", () => {
  it("is named rank-run-<UTC stamp>.json", () => {
    expect(rankRunFileName("2026-12-12T05:06:07.890Z")).toBe("rank-run-2026-12-12T05-06-07Z.json");
  });
  it("holds the copy check, origins, blocked requests and runs, and no passage or question text", () => {
    const ref = parseReference(reference(), pairs);
    const checks = pairs.queries.map((q) => copyCheckQuery(q, ref, q.passages.map((p) => 10 - "abcde".indexOf(p.id.slice(-1)))));
    const file = buildRankRun({
      startedAt: "2026-12-12T05:06:07.890Z",
      model: { repo: "<repo>", revision: "<commit>", dtype: "q8" },
      copyCheck: checks,
      origins: ["https://huggingface.co"],
      blocked: [],
      modelBytes: 1234,
      rankTimeoutS: 180,
      gpuAdapter: null,
      loadMs: null,
      cold: false,
      runs: [runRecord({ questionId: "Q01", query: "q", searchedAt: "t", pubmedTop: ["1"], shown: ["1"], order: "medcpt", rankMs: 3 })],
    });
    expect(file.copyCheck.pass).toBe(true);
    expect(file.copyCheck.queries).toHaveLength(4);
    expect(file.spec).toBe("SPEC-025");
    expect(file.rankTimeoutS).toBe(180); // SPEC-025 A3: the budget that produced the run
    const json = JSON.stringify(file);
    for (const q of pairs.queries) {
      expect(json).not.toContain(q.text);
      for (const p of q.passages) expect(json).not.toContain(p.text);
    }
  });
  it("fails the copy check when any query differs", () => {
    const ref = parseReference(reference(), pairs);
    const checks = pairs.queries.map((q, i) => copyCheckQuery(q, ref, q.passages.map((p) => (i === 2 ? "abcde".indexOf(p.id.slice(-1)) : 10 - "abcde".indexOf(p.id.slice(-1))))));
    const file = buildRankRun({ startedAt: "2026-12-12T05:06:07.890Z", model: { repo: "r", revision: "c", dtype: "q8" }, copyCheck: checks, origins: [], blocked: [], modelBytes: null, rankTimeoutS: 180, gpuAdapter: null, loadMs: null, cold: false, runs: [] });
    expect(file.copyCheck.pass).toBe(false);
  });
});

describe("orderFromLabel (SPEC-025 D9 label texts)", () => {
  it("reads each order back from its exact label, and nothing else", () => {
    for (const k of Object.keys(ORDER_LABEL) as RankOrder[]) expect(orderFromLabel(ORDER_LABEL[k])).toBe(k);
    expect(orderFromLabel("  Order: PubMed's  ")).toBe("pubmed");
    expect(orderFromLabel("Order: MedCPT")).toBeNull();
    expect(orderFromLabel("")).toBeNull();
  });
});

describe("the live check's budget (SPEC-025 A3)", () => {
  it("waits for an order 60 s longer than the ranking budget", () => {
    expect(rankWaitMs(180)).toBe(240_000);
    expect(rankWaitMs(EVAL_RANK_TIMEOUT_S)).toBeGreaterThan(EVAL_RANK_TIMEOUT_S * 1000);
  });

  it("the spec waits on and records the eval build's budget", () => {
    const src = readFileSync(path.resolve(__dirname, "..", "..", "e2e", "medcpt-live", "copy-and-run.spec.ts"), "utf8");
    expect(src).toMatch(/rankWaitMs\(EVAL_RANK_TIMEOUT_S\)/);
    expect(src).toMatch(/rankTimeoutS: EVAL_RANK_TIMEOUT_S/);
    expect(src).not.toMatch(/RANK_WAIT_MS = 3 \* 60_000/);
  });
});

describe("the run records the GPU adapter, the cold load and the origins (SPEC-027 D5, M5)", () => {
  const base = { startedAt: "2026-12-12T05:06:07.890Z", model: { repo: "r", revision: "c", dtype: "q8" }, copyCheck: [], origins: [], blocked: [], modelBytes: null, rankTimeoutS: 180, runs: [] };
  it("buildRankRun carries gpuAdapter, loadMs and cold", () => {
    const file = buildRankRun({ ...base, gpuAdapter: { vendor: "apple", architecture: "metal-3" }, loadMs: 4321, cold: true });
    expect(file.gpuAdapter).toEqual({ vendor: "apple", architecture: "metal-3" });
    expect(file.loadMs).toBe(4321);
    expect(file.cold).toBe(true);
    const none = buildRankRun({ ...base, gpuAdapter: null, loadMs: null, cold: false });
    expect(none.gpuAdapter).toBeNull();
    expect(none.loadMs).toBeNull();
    expect(none.cold).toBe(false);
  });
  it("originsOffList returns only origins outside ALLOWED_ORIGINS, and [] for allowed ones (M5)", () => {
    expect(originsOffList([...ALLOWED_ORIGINS])).toEqual([]);
    expect(originsOffList([ALLOWED_ORIGINS[0], "https://evil.example"])).toEqual(["https://evil.example"]);
  });
});

describe("MedCPT's own Chrome profile folder (SPEC-027 D5)", () => {
  it("defaults to papergraph-medcpt-profile under the temp dir, and MEDCPT_PROFILE_DIR overrides it", () => {
    const d = medcptProfileDir(undefined, os.tmpdir());
    expect(path.basename(d)).toBe("papergraph-medcpt-profile");
    expect(medcptProfileDir("/x/papergraph-medcpt-profile-2", os.tmpdir())).toBe("/x/papergraph-medcpt-profile-2");
  });
  it("the delete guard refuses /, home, the temp dir and the model trial's cache, and accepts the default", () => {
    for (const bad of ["/", os.homedir(), os.tmpdir(), path.join(os.tmpdir(), "papergraph-model-trial-cache")]) expect(() => assertSafeProfileDir(bad)).toThrow();
    expect(() => assertSafeProfileDir(medcptProfileDir(undefined, os.tmpdir()))).not.toThrow();
  });
  it("the spec times the first scoring call as loadMs, not the switch's data-load-ms", () => {
    const src = readFileSync(path.resolve(__dirname, "..", "..", "e2e", "medcpt-live", "copy-and-run.spec.ts"), "utf8");
    expect(src).toMatch(/warm-up question/);
    expect(src).not.toMatch(/getAttribute\("data-load-ms"\)/);
    expect(src).toMatch(/assertSafeProfileDir\(PROFILE_DIR\)/);
  });
});
