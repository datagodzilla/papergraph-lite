import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { HighlightedText } from "@/components/results/highlighted-text";
import { metricLabel } from "@/components/results/metric-text";
import { metricsShown } from "@/lib/config";
import type { Metric } from "@/lib/evidence/metrics";
import type { EvidenceSentence } from "@/lib/evidence/sentences";
import type { ArticleView } from "@/lib/graph";
import type { TitleSource } from "@/lib/types";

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

export function pubmedUrl(pmid: string): string {
  return `https://pubmed.ncbi.nlm.nih.gov/${encodeURIComponent(pmid)}/`;
}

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
}) {
  const r = a.record;
  const quotedIds = new Set(quoted.map((s) => s.id));
  const byId = new Map(a.sentences.map((s) => [s.id, s]));
  const note = titleNote(r.titleSource);
  return (
    <Card data-testid="article-card" data-pmid={r.pmid} className="w-full min-w-0">
      <CardHeader>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="secondary">#{a.rank} in PubMed order</Badge>
          <Badge variant="outline" title={a.studyType.source ? `From PubMed's ${a.studyType.source === "mesh" ? "MeSH terms" : "article types"}` : undefined}>
            {a.studyType.label}
          </Badge>
          {r.retracted ? <Badge variant="destructive">Retracted</Badge> : null}
        </div>
        <CardTitle className="whitespace-normal break-words text-base">
          <HighlightedText text={r.title} terms={terms} />
        </CardTitle>
        {note ? <p className="text-xs text-muted-foreground">{note}</p> : null}
        <p className="text-sm text-muted-foreground">
          {r.journal} · {r.year ?? "Year not stated"} ·{" "}
          <a
            href={pubmedUrl(r.pmid)}
            target="_blank"
            rel="noopener noreferrer"
            className="underline underline-offset-4"
          >
            PubMed {r.pmid}
          </a>{" "}
          · Citations: {citationText(a, citationsPending)}
        </p>
      </CardHeader>
      <CardContent className="flex flex-col gap-3 text-sm">
        {quoted.length > 0 ? (
          <section aria-label="Quoted in the answer">
            <h3 className="font-medium">Quoted in the answer</h3>
            <ul className="list-disc pl-5">
              {quoted.map((s) => (
                <li key={s.id} id={`s-${s.id}`}>
                  <HighlightedText text={s.text} terms={terms} />
                </li>
              ))}
            </ul>
          </section>
        ) : null}
        <section aria-label="Best-matching sentences">
          <h3 className="font-medium">Best-matching sentences</h3>
          {a.top.length === 0 ? (
            <p className="text-muted-foreground">No abstract sentence matched the question&apos;s terms.</p>
          ) : (
            <ul className="list-disc pl-5">
              {a.top.map((s) => (
                <li key={s.id} id={quotedIds.has(s.id) ? undefined : `s-${s.id}`}>
                  <HighlightedText text={s.text} terms={terms} />
                </li>
              ))}
            </ul>
          )}
        </section>
        {showMetrics ? (
          <section aria-label="Metrics">
            <h3 className="font-medium">Metrics</h3>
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
          <section aria-label="Criteria">
            <h3 className="font-medium">Possible inclusion or exclusion criteria</h3>
            <ul className="list-disc pl-5">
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
            <summary className="cursor-pointer font-medium">Full abstract</summary>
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
      </CardContent>
    </Card>
  );
}
