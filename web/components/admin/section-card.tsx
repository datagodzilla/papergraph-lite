import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { SectionView, Tone } from "@/lib/admin/view";

const TONE: Record<Tone, string> = {
  pass: "bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-300",
  fail: "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300",
  incomplete: "bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-300",
  none: "bg-muted text-muted-foreground",
};

/** One kind of result: a heading, the off-the-site tag when it applies, and its rows (or "Not run"). Renders view-model text only. */
export function SectionCard({ section }: { section: SectionView }) {
  return (
    <Card data-testid={`admin-${section.kind}`}>
      <CardHeader>
        <CardTitle>
          <h2 data-kind={section.kind} className="text-lg font-semibold">
            {section.title}
          </h2>
        </CardTitle>
        <CardDescription>{section.blurb}</CardDescription>
        {section.offTag ? (
          <div>
            <Badge variant="outline" data-testid="off-tag">
              {section.offTag}
            </Badge>
          </div>
        ) : null}
      </CardHeader>
      <CardContent>
        {section.notRun ? (
          <p className="text-sm text-muted-foreground">{section.notRun}</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Commit</TableHead>
                <TableHead>Score</TableHead>
                <TableHead>Result</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {section.rows.map((r, i) => (
                <TableRow key={`${r.date}-${r.commit}-${i}`} data-testid="admin-row">
                  <TableCell data-cell="date">{r.date}</TableCell>
                  <TableCell data-cell="commit">
                    <code className="text-xs">{r.commit}</code>
                  </TableCell>
                  <TableCell data-cell="score" className="whitespace-normal">
                    {r.headline}
                    {r.detail ? <span className="block text-xs text-muted-foreground">{r.detail}</span> : null}
                    {r.note ? <span className="block text-xs text-muted-foreground">{r.note}</span> : null}
                  </TableCell>
                  <TableCell data-cell="result">
                    <Badge variant="secondary" className={TONE[r.verdict.tone]}>
                      {r.verdict.label}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
        {section.earlier ? <p className="mt-2 text-xs text-muted-foreground">{section.earlier}</p> : null}
      </CardContent>
    </Card>
  );
}
