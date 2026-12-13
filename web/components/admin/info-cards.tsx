import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { AdminView } from "@/lib/admin/view";

/** The build header: commit, time and the three switch states. */
export function BuildHeader({ header }: { header: AdminView["header"] }) {
  return (
    <header className="flex flex-col gap-2">
      <h1 className="text-2xl font-semibold">PaperGraph Lite: admin</h1>
      <p className="text-sm text-muted-foreground">How the site&apos;s tests and evals have scored, and when it was deployed.</p>
      <p data-testid="build-line" className="text-sm">
        {header.title}
      </p>
      <ul className="flex flex-wrap gap-2" aria-label="Switches on the site">
        {header.switches.map((s) => (
          <li key={s.label}>
            <Badge variant="outline">
              {s.label}: {s.on ? "on" : "off"}
            </Badge>
          </li>
        ))}
      </ul>
    </header>
  );
}

export function PublicNotice() {
  return (
    <p data-testid="public-notice" className="rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-950 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-100">
      <strong>This page is public.</strong> A static site can&apos;t keep a page private, so anyone can open it. It holds no visitor
      data, no questions people typed, no article text and no keys: only test results and release history.
    </p>
  );
}

export function ChecksCard({ checks }: { checks: AdminView["checks"] }) {
  return (
    <Card data-testid="admin-checks">
      <CardHeader>
        <CardTitle>
          <h2 data-kind="checks" className="text-lg font-semibold">
            Checks
          </h2>
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-2 text-sm">
        <p>{checks.text}</p>
        {checks.link ? (
          <p>
            <a href={checks.link.href} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">
              {checks.link.label}
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
          </p>
        ) : null}
      </CardContent>
    </Card>
  );
}

export function DeployCard({ deploys }: { deploys: AdminView["deploys"] }) {
  return (
    <Card data-testid="admin-deploys">
      <CardHeader>
        <CardTitle>
          <h2 data-kind="deploys" className="text-lg font-semibold">
            Deploy history
          </h2>
        </CardTitle>
      </CardHeader>
      <CardContent>
        {deploys.length === 0 ? (
          <p className="text-sm text-muted-foreground">No releases recorded</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Deployed</TableHead>
                <TableHead>Commit</TableHead>
                <TableHead>What changed</TableHead>
                <TableHead>Decision</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {deploys.map((d) => (
                <TableRow key={`${d.date}-${d.commit}`}>
                  <TableCell>{d.date}</TableCell>
                  <TableCell>
                    <code className="text-xs">{d.commit}</code>
                  </TableCell>
                  <TableCell className="whitespace-normal">{d.summary}</TableCell>
                  <TableCell>{d.decision}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}
