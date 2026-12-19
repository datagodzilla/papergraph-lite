import { citationText, metricsStateText, pubmedUrl, titleNote, type MetricsState } from "@/components/results/article-card";
import { HighlightedText } from "@/components/results/highlighted-text";
import { metricLabel } from "@/components/results/metric-text";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { metricsShown } from "@/lib/config";
import type { Metric } from "@/lib/evidence/metrics";
import type { ArticleView } from "@/lib/graph";

const NOT_STATED = "Not stated in the abstract";

/** Comparison table (R7). Hidden on narrow screens, where the cards carry the same facts. */
export function ResultsTable({
  articles,
  terms,
  citationsPending,
  showMetrics = metricsShown(),
  metrics,
  metricsState = "labelled",
}: {
  articles: ArticleView[];
  terms: string[];
  citationsPending: boolean;
  /** SPEC-011: with false the Sample size and Metrics columns are left out. */
  showMetrics?: boolean;
  /** The page's labelled metrics by PMID (SPEC-031 D4). A paper with no entry reads as not stated. */
  metrics?: Map<string, Metric[]>;
  /** Where each paper's metrics stand, by PMID (a paper missing from the map reads as waiting), or one state for all. Default "labelled". */
  metricsState?: MetricsState | Map<string, MetricsState>;
}) {
  return (
    <div className="hidden w-full overflow-hidden rounded-xl border bg-card md:block">
      <Table>
        <caption className="sr-only">Papers in PubMed order</caption>
        <TableHeader className="bg-subtle [&_th]:text-xs [&_th]:font-semibold [&_th]:text-muted-foreground">
          <TableRow>
            <TableHead scope="col">Rank</TableHead>
            <TableHead scope="col">Title</TableHead>
            <TableHead scope="col">Year</TableHead>
            <TableHead scope="col">Study type</TableHead>
            {showMetrics ? <TableHead scope="col">Sample size</TableHead> : null}
            {showMetrics ? <TableHead scope="col">Metrics</TableHead> : null}
            <TableHead scope="col">Citations</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {articles.map((a) => {
            const own = metrics?.get(a.record.pmid) ?? [];
            const sizes = own.filter((m) => m.kind === "n");
            const others = own.filter((m) => m.kind !== "n");
            const note = titleNote(a.record.titleSource);
            const st = typeof metricsState === "string" ? metricsState : (metricsState.get(a.record.pmid) ?? "waiting");
            const stText = metricsStateText(st);
            return (
              <TableRow key={a.record.pmid} data-testid="table-row" data-pmid={a.record.pmid}>
                <TableCell className="font-semibold">{a.rank}</TableCell>
                <TableCell className="max-w-xs whitespace-normal break-words">
                  <a
                    href={pubmedUrl(a.record.pmid)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline underline-offset-4"
                  >
                    <HighlightedText text={a.record.title} terms={terms} />
                  </a>{" "}
                  {a.record.retracted ? <Badge variant="destructive">Retracted</Badge> : null}
                  {note ? <span className="block text-xs text-muted-foreground">{note}</span> : null}
                </TableCell>
                <TableCell>{a.record.year ?? "Not stated"}</TableCell>
                <TableCell>{a.studyType.label}</TableCell>
                {showMetrics ? (
                  <TableCell>
                    {stText ?? (sizes.length ? sizes.map((m) => metricLabel(m).replace("Sample size ", "")).join(", ") : NOT_STATED)}
                  </TableCell>
                ) : null}
                {showMetrics ? (
                  <TableCell className="whitespace-normal">
                    {stText ?? (others.length ? others.map(metricLabel).join("; ") : NOT_STATED)}
                  </TableCell>
                ) : null}
                <TableCell>{citationText(a, citationsPending)}</TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
