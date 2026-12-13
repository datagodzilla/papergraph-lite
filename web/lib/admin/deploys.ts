import fs from "node:fs";
import path from "node:path";

export interface DeployRow {
  date: string;
  commit: string;
  summary: string;
  decision: string;
}

const FIELDS = ["date", "commit", "summary", "decision"] as const;

/** Reads the committed release history, newest first. Errors name the file by base name only (SPEC-029 D15). */
export function loadDeploys(file: string): DeployRow[] {
  const name = path.basename(file);
  const parsed: unknown = JSON.parse(fs.readFileSync(file, "utf8"));
  if (!Array.isArray(parsed)) throw new Error(`${name}: expected an array of deploy rows`);
  const rows = parsed.map((item, i) => {
    const row = item as Record<string, unknown>;
    for (const f of FIELDS) {
      if (typeof row?.[f] !== "string" || row[f] === "") throw new Error(`${name}: row ${i} is missing "${f}"`);
    }
    if (Number.isNaN(Date.parse(row.date as string))) throw new Error(`${name}: row ${i} has an unparseable date`);
    return row as unknown as DeployRow;
  });
  return rows.sort((a, b) => Date.parse(b.date) - Date.parse(a.date));
}
