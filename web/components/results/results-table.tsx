import { citationText, pubmedUrl } from "@/components/results/article-card";
import { HighlightedText } from "@/components/results/highlighted-text";
import { metricLabel } from "@/components/results/metric-text";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { ArticleView } from "@/lib/graph";

const NOT_STATED = "Not stated in the abstract";

/** Comparison table (R7). Hidden on narrow screens, where the cards carry the same facts. */
export function ResultsTable({
  articles,
  terms,
  citationsPending,
}: {
  articles: ArticleView[];
  terms: string[];
  citationsPending: boolean;
}) {
  return (
    <div className="hidden w-full md:block">
      <Table>
        <caption className="sr-only">Papers in PubMed order</caption>
        <TableHeader>
          <TableRow>
            <TableHead scope="col">Rank</TableHead>
            <TableHead scope="col">Title</TableHead>
            <TableHead scope="col">Year</TableHead>
            <TableHead scope="col">Study type</TableHead>
            <TableHead scope="col">Sample size</TableHead>
            <TableHead scope="col">Metrics</TableHead>
            <TableHead scope="col">Citations</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {articles.map((a) => {
            const sizes = a.metrics.filter((m) => m.kind === "n");
            const others = a.metrics.filter((m) => m.kind !== "n");
            return (
              <TableRow key={a.record.pmid} data-testid="table-row" data-pmid={a.record.pmid}>
                <TableCell>{a.rank}</TableCell>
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
                </TableCell>
                <TableCell>{a.record.year ?? "Not stated"}</TableCell>
                <TableCell>{a.studyType.label}</TableCell>
                <TableCell>
                  {sizes.length ? sizes.map((m) => metricLabel(m).replace("Sample size ", "")).join(", ") : NOT_STATED}
                </TableCell>
                <TableCell className="whitespace-normal">
                  {others.length ? others.map(metricLabel).join("; ") : NOT_STATED}
                </TableCell>
                <TableCell>{citationText(a, citationsPending)}</TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
