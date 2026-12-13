/** Turns loaded results, build info and deploy rows into plain display data (SPEC-029 D10 to D16). All page copy lives here. */
import type { BuildInfo } from "./build-info";
import type { DeployRow } from "./deploys";
import type { AdminRow, Kind, KindSection } from "./types";

export const DEPLOY_RULE =
  "This page is deployed only if every check in the run that built it passes: lint, type check, unit tests, browser tests and pytest.";

export type Tone = "pass" | "fail" | "incomplete" | "none";

export interface RowView {
  date: string;
  commit: string;
  headline: string;
  detail: string | null;
  note: string | null;
  verdict: { label: string; tone: Tone };
}

export interface SectionView {
  kind: Kind;
  title: string;
  blurb: string;
  offTag: string | null;
  notRun: string | null;
  rows: RowView[];
  earlier: string | null;
}

export interface AdminView {
  header: { title: string; switches: { label: string; on: boolean }[] };
  sections: SectionView[];
  checks: { text: string; link: { href: string; label: string } | null };
  deploys: { date: string; commit: string; summary: string; decision: string }[];
}

const num = (r: AdminRow, k: string): number => r.numbers[k] as number;
const fixed3 = (n: number): string => n.toFixed(3);
const signed3 = (n: number): string => `${n < 0 ? "-" : "+"}${Math.abs(n).toFixed(3)}`;
const seconds = (ms: number): string => `${(ms / 1000).toFixed(1)} s`;
const day = (iso: string): string => iso.slice(0, 10);
/** "2030-03-04T05:06:07Z" becomes "2030-03-04 05:06 UTC"; a bare date stays as it is. */
function minute(iso: string): string {
  return iso.includes("T") ? `${iso.slice(0, 10)} ${iso.slice(11, 16)} UTC` : iso;
}

function verdictOf(r: AdminRow): RowView["verdict"] {
  switch (r.verdict) {
    case "pass":
      return { label: "Pass", tone: "pass" };
    case "fail":
      return { label: "Fail", tone: "fail" };
    case "incomplete":
      return { label: "Incomplete", tone: "incomplete" };
    default:
      return { label: "Not scored here", tone: "none" };
  }
}

function content(r: AdminRow): { headline: string; detail: string | null; note: string | null } {
  switch (r.kind) {
    case "search": {
      const k = num(r, "hitAt5");
      const total = num(r, "questions");
      const note = r.rescoreOf ? `Re-score of ${r.rescoreOf}` : null;
      // M4-F2: a run whose searches stopped, failed or found nothing must not look like a clean one. scoring.ts counts
      // `returned` as ok searches with at least one PMID, and returned < questions fails the run on its own.
      const failed = num(r, "failed");
      const empty = Math.max(0, total - num(r, "returned") - failed);
      const searches = (n: number) => `${n} ${n === 1 ? "search" : "searches"}`;
      const failedText =
        (failed > 0 ? ` · ${searches(failed)} stopped or failed` : "") + (empty > 0 ? ` · ${searches(empty)} returned no papers` : "");
      if (r.numbers.complete !== true) {
        const unrated = num(r, "unratedCount");
        return { headline: `${k} of ${total} so far · ${unrated} ${unrated === 1 ? "paper" : "papers"} unrated${failedText}`, detail: null, note };
      }
      return { headline: `${k} of ${total} · needs ${num(r, "hitsNeeded")}${failedText}`, detail: null, note };
    }
    case "rank":
      return {
        headline: `nDCG@10 ${fixed3(num(r, "meanMedcpt"))} vs ${fixed3(num(r, "meanPubmed"))} (${signed3(num(r, "difference"))})`,
        detail: `Needs at least +${fixed3(num(r, "ndcgMarginThreshold"))} · median ${seconds(num(r, "medianMs50"))} for 50 papers, limit ${seconds(num(r, "speedThresholdMs"))}`,
        note: null,
      };
    case "metrics":
      return {
        headline: `Precision ${fixed3(num(r, "precision"))} · recall ${fixed3(num(r, "recall"))}`,
        detail: `Needs precision ${fixed3(num(r, "precisionThreshold"))} and recall ${fixed3(num(r, "recallThreshold"))}`,
        note: null,
      };
    default:
      return { headline: `${num(r, "answered")} of ${num(r, "total")} answered`, detail: `Model: ${String(r.numbers.modelId)}`, note: null };
  }
}

function rowView(r: AdminRow): RowView {
  return { date: day(r.date), commit: r.commit ?? "not committed", ...content(r), verdict: verdictOf(r) };
}

const META: Record<Kind, { title: string; tag: string; blurb: string }> = {
  search: { title: "Live search", tag: "live search", blurb: "Does a relevant paper appear in the top 5? Needs at least 8 of 10 questions." },
  answers: { title: "Cited answer", tag: "cited answer", blurb: "How many questions the in-browser model answered with checked citations." },
  rank: { title: "MedCPT ranking", tag: "MedCPT ranking", blurb: "Ranking quality against PubMed's own order, and speed." },
  metrics: { title: "Metric extraction", tag: "metric extraction", blurb: "Precision and recall of the numbers pulled from abstracts." },
};
const ORDER: Kind[] = ["search", "answers", "rank", "metrics"];

export function buildAdminView(results: Record<Kind, KindSection>, info: BuildInfo, deploys: DeployRow[]): AdminView {
  const off = (kind: Kind): string | null => {
    const on = { search: true, answers: info.switches.answer, rank: info.switches.medcpt, metrics: info.switches.metrics }[kind];
    return on ? null : `Off on the site: ${META[kind].tag} stays off until its gate passes`;
  };
  const sections = ORDER.map((kind): SectionView => {
    const s = results[kind];
    return {
      kind,
      ...META[kind],
      offTag: off(kind),
      notRun: s.rows.length === 0 ? "Not run" : null,
      rows: s.rows.map(rowView),
      earlier: s.earlier > 0 ? `${s.earlier} earlier ${s.earlier === 1 ? "run" : "runs"}` : null,
    };
  });
  const link = info.runUrl ? { href: info.runUrl, label: "Open the run that built this page" } : null;
  const checks =
    info.kind === "deploy"
      ? { text: DEPLOY_RULE, link }
      : info.kind === "ci-not-deploy"
        ? { text: "Not a deploy build", link }
        : { text: "Local build, not deployed", link: null };
  return {
    header: {
      title: `This build: ${info.commit}, built ${minute(info.builtAt)}`,
      switches: [
        { label: "Metrics", on: info.switches.metrics },
        { label: "Cited answer", on: info.switches.answer },
        { label: "MedCPT ranking", on: info.switches.medcpt },
      ],
    },
    sections,
    checks,
    deploys: deploys.map((d) => ({ date: minute(d.date), commit: d.commit, summary: d.summary, decision: d.decision })),
  };
}
