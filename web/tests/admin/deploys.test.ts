import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { loadDeploys } from "@/lib/admin/deploys";
import { realGitExec } from "@/lib/admin/git";

const realFile = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..", "eval", "deploys.json");

function tempFile(content: unknown): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "deploys-"));
  const file = path.join(dir, "deploys.json");
  fs.writeFileSync(file, JSON.stringify(content));
  return file;
}

const row = { date: "2026-12-07T01:56:40Z", commit: "940939a", summary: "s", decision: "D" };

describe("loadDeploys", () => {
  it("reads newest first", () => {
    const older = { ...row, commit: "aaaaaaa" };
    const newer = { ...row, commit: "bbbbbbb", date: "2026-12-08T00:00:00Z" };
    expect(loadDeploys(tempFile([older, newer])).map((r) => r.commit)).toEqual(["bbbbbbb", "aaaaaaa"]);
  });

  it("rejects a row missing a field or with a bad date", () => {
    const missing: Record<string, string> = { ...row };
    delete missing.summary;
    expect(() => loadDeploys(tempFile([missing]))).toThrow(/deploys\.json/);
    expect(() => loadDeploys(tempFile([{ ...row, date: "not a date" }]))).toThrow(/deploys\.json/);
  });

  it("names the file by base name only in errors", () => {
    // The error is caught outside expect, so a loadDeploys that stops throwing fails here (M4-T4c).
    const file = tempFile([{ ...row, date: "nope" }]);
    let message: string | null = null;
    try {
      loadDeploys(file);
    } catch (e) {
      message = (e as Error).message;
    }
    expect(message).not.toBeNull();
    expect(message).toContain("deploys.json");
    expect(message).not.toContain(path.dirname(file));
  });

  it("every committed deploy commit exists in git", () => {
    const rows = loadDeploys(realFile);
    expect(rows.length).toBeGreaterThan(0);
    for (const r of rows) {
      expect(realGitExec(["cat-file", "-t", r.commit]).trim()).toBe("commit");
    }
  });
});
