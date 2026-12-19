import { HighlightedText } from "@/components/results/highlighted-text";
import { metricLabel } from "@/components/results/metric-text";
import { PaperActions } from "@/components/results/paper-actions";
import { doiUrl } from "@/components/results/paper-links";
import { allAuthors, firstAuthorLine, sourceLine } from "@/lib/cite";
import { metricsShown } from "@/lib/config";
import type { Metric } from "@/lib/evidence/metrics";
import type { EvidenceSentence } from "@/lib/evidence/sentences";
import type { ArticleView } from "@/lib/graph";
import { TINT_CLASS, studyTint } from "@/lib/theme";
import type { TitleSource } from "@/lib/types";
import { cn } from "@/lib/utils";

/** What is happening to a paper's metrics (DECISION-METRICS-WAITING-TEXT-20261214). "unavailable": model not loaded or no budget; "no_webgpu": this browser can never load it. */
export type MetricsState = "unavailable" | "no_webgpu" | "waiting" | "labelled" | "failed";

/** The text for a paper whose metrics are not (yet) shown; null once it is labelled. */
export function metricsStateText(state: MetricsState): string | null {
  if (state === "unavailable") return "Load the model to see metrics";
  if (state === "no_webgpu") return "Metrics need a browser with WebGPU";
  if (state === "waiting") return "Reading the numbers…";
  if (state === "failed") return "Couldn't read the numbers";
  return null;
}

export { pubmedUrl } from "@/components/results/paper-links";

/** A short note when the title isn't PubMed's English title (SPEC-012 D6); null otherwise. */
export function titleNote(source: TitleSource): string | null {
  if (source === "vernacular") return "Original-language title";
  if (source === "missing") return "No English title";
  return null;
}

export function citationText(a: ArticleView, pending: boolean): string {
  if (a.citations !== null) return String(a.citations);
  return pending ? "Loading…" : "Not available";
}

/** One paper. All article text goes through HighlightedText or plain React text. */
export function ArticleCard({
  article: a,
  terms,
  citationsPending,
  showMetrics = metricsShown(),
  metrics = [],
  metricsState = "labelled",
  quoted = [],
  maxCitations,
}: {
  article: ArticleView;
  terms: string[];
  citationsPending: boolean;
  /** SPEC-011: with false the card has no Metrics section at all. */
  showMetrics?: boolean;
  /** This paper's labelled metrics from the page's map (SPEC-031 D4); empty until the model has labelled it. */
  metrics?: Metric[];
  /** Where this paper's metrics stand; the default keeps the text for a labelled paper. */
  metricsState?: MetricsState;
  /** This paper's sentences quoted in the answer. Each gets the citation target `s-<id>` (R15). */
  quoted?: EvidenceSentence[];
  /** The page's highest citation count; the card's citation bar is scaled to it (SPEC-036 D8). */
  maxCitations?: number;
}) {
  const r = a.record;
  const quotedIds = new Set(quoted.map((s) => s.id));
  const byId = new Map(a.sentences.map((s) => [s.id, s]));
  const note = titleNote(r.titleSource);
  const tint = studyTint(a.studyType.label);
  const bar = a.citations === null ? null : maxCitations ? Math.round((a.citations / maxCitations) * 100) : 0;
  const h3 = "text-[11px] font-bold tracking-[0.05em] text-muted-foreground uppercase";
  // SPEC-037 D3 to D5: details read from the same PubMed record; display only.
  const authorLine = firstAuthorLine(r);
  const src = sourceLine(r);
  const doi = r.bib?.doi ?? "";
  const anyMajor = r.mesh.some((m) => m.major);
  return (
    <article
      data-testid="article-card"
      data-pmid={r.pmid}
      className={cn(
        "flex w-full min-w-0 gap-4 rounded-[14px] border bg-card p-4 shadow-xs sm:px-5 sm:py-[18px]",
        quoted.length > 0 && "border-primary/60",
      )}
    >
      <div
        data-testid="rank"
        className="flex size-[34px] shrink-0 items-center justify-center rounded-[10px] bg-muted text-[15px] font-semibold text-foreground-2"
      >
        {a.rank}
        <span className="sr-only"> in PubMed order</span>
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-2.5">
        <div className="flex flex-col gap-1.5">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0 flex-[1_1_320px] text-base leading-snug font-semibold break-words whitespace-normal">
              <HighlightedText text={r.title} terms={terms} />
            </div>
            {quoted.length > 0 ? (
              <span data-testid="quoted-badge" className="rounded-full bg-accent-soft px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap text-accent-ink">
                Quoted in the answer
              </span>
            ) : null}
            {r.retracted ? (
              <span className="rounded-full bg-destructive px-2.5 py-0.5 text-xs font-semibold text-card">Retracted</span>
            ) : null}
          </div>
          {note ? <p className="text-xs text-muted-foreground">{note}</p> : null}
          {authorLine ? (
            <p data-testid="author-line" title={allAuthors(r)} className="text-[13px] text-foreground-2">
              {authorLine}
            </p>
          ) : null}
          <p className="text-[13px] break-words text-muted-foreground">
            <strong className="font-semibold text-foreground-2">{r.journal}</strong>. {src || "Year not stated"} ·{" "}
            <span className="font-mono text-xs">PMID {r.pmid}</span>
            {doi ? (
              <>
                {" · "}
                <a href={doiUrl(doi)} target="_blank" rel="noopener noreferrer" className="font-mono text-xs text-accent-ink hover:underline">
                  doi: {doi}
                </a>
              </>
            ) : null}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <span
              data-tint={tint}
              className={cn("rounded-md px-2 py-0.5 text-xs font-semibold", TINT_CLASS[tint])}
              title={a.studyType.source ? `From PubMed's ${a.studyType.source === "mesh" ? "MeSH terms" : "article types"}` : undefined}
            >
              {a.studyType.label}
            </span>
            <span className="flex items-center gap-2 text-xs text-foreground-2">
              {bar === null ? null : (
                <span aria-hidden="true" className="block h-1.5 w-[72px] overflow-hidden rounded-full bg-muted">
                  <span data-testid="citation-bar" className="block h-full rounded-full bg-primary" style={{ width: `${bar}%` }} />
                </span>
              )}
              Citations: {citationText(a, citationsPending)}
              <span className="text-muted-foreground">· iCite</span>
            </span>
          </div>
          <PaperActions record={r} />
        </div>
        <div className="flex flex-col gap-3 text-sm">
          {quoted.length > 0 ? (
            <section aria-label="Quoted in the answer" className="flex flex-col gap-1.5">
              <h3 className={h3}>Quoted in the answer</h3>
              <ul className="flex flex-col gap-2">
                {quoted.map((s) => (
                  <li key={s.id} className="scroll-mt-24 rounded-[10px] bg-accent-soft px-3 py-2.5 leading-relaxed" id={`s-${s.id}`}>
                    <HighlightedText text={s.text} terms={terms} />
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
          <section aria-label="Best-matching sentences" className="flex flex-col gap-1.5">
            <h3 className={h3}>Best-matching sentences</h3>
            {a.top.length === 0 ? (
              <p className="text-muted-foreground">No abstract sentence matched the question&apos;s terms.</p>
            ) : (
              <ul className="flex flex-col gap-2">
                {a.top.map((s) => (
                  <li
                    key={s.id}
                    id={quotedIds.has(s.id) ? undefined : `s-${s.id}`}
                    className="flex scroll-mt-24 items-start gap-2.5 rounded-[10px] bg-subtle px-3 py-2.5"
                  >
                    <span data-testid="sentence-id" className="mt-0.5 shrink-0 rounded-md border bg-card px-1.5 font-mono text-[11px] text-muted-foreground">{s.id}</span>
                    <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                      {s.section ? (
                        <span data-testid="sentence-section" className="text-[11px] font-bold tracking-[0.05em] text-muted-foreground uppercase">{s.section}</span>
                      ) : null}
                      <HighlightedText text={s.text} terms={terms} className="leading-relaxed text-foreground-2" />
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
          {showMetrics ? (
            <section aria-label="Metrics" className="flex flex-col gap-1.5">
              <h3 className={h3}>Metrics</h3>
              {metricsStateText(metricsState) !== null ? (
                <p className="text-muted-foreground">{metricsStateText(metricsState)}</p>
              ) : metrics.length === 0 ? (
                <p className="text-muted-foreground">Not stated in the abstract</p>
              ) : (
                <ul className="flex flex-col gap-1">
                  {metrics.map((m, i) => (
                    <li key={`${m.sentenceId}-${i}`}>
                      <strong>{metricLabel(m)}</strong>
                      <span className="block text-xs text-muted-foreground">
                        From the abstract: <q>{byId.get(m.sentenceId)?.text ?? m.raw}</q>
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ) : null}
          {a.criteria.length > 0 ? (
            <section aria-label="Criteria" className="flex flex-col gap-1.5">
              <h3 className={h3}>Possible inclusion or exclusion criteria</h3>
              <ul className="list-disc pl-5 text-foreground-2">
                {a.criteria.map((s) => (
                  <li key={s.id}>
                    <q>{s.text}</q>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
          {r.abstract.length > 0 ? (
            <details>
              <summary className="min-h-8 cursor-pointer font-semibold text-accent-ink">Full abstract</summary>
              <div className="mt-2 flex flex-col gap-2">
                {r.abstract.map((p, i) => (
                  <p key={i}>
                    {p.label ? <strong>{p.label}: </strong> : null}
                    <HighlightedText text={p.text} terms={terms} />
                  </p>
                ))}
              </div>
            </details>
          ) : (
            <p className="text-muted-foreground">This record has no abstract.</p>
          )}
          {r.mesh.length > 0 ? (
            <section aria-label="MeSH terms" className="flex flex-wrap items-center gap-1.5">
              <h3 className={cn(h3, "mr-1")}>MeSH terms</h3>
              <ul className="contents">
                {r.mesh.map((m, i) => (
                  <li
                    key={`${m.code}-${i}`}
                    data-testid="mesh-term"
                    data-major={m.major ? "true" : undefined}
                    className={cn(
                      "rounded-full px-2.5 py-0.5 text-xs",
                      m.major ? "bg-accent-soft font-semibold text-accent-ink" : "bg-muted text-foreground-2",
                    )}
                  >
                    {m.name}
                    {m.major ? <span aria-label=" (major topic)">*</span> : null}
                  </li>
                ))}
              </ul>
              {anyMajor ? <span className="text-xs text-muted-foreground">* major topic</span> : null}
            </section>
          ) : null}
        </div>
      </div>
    </article>
  );
}
