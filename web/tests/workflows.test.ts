import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { parse } from "yaml";

// AC18: pull requests can't deploy or read secrets, and each job gets only the access it needs.
// R23: a push to main deploys only if the checks pass, so no check may be skippable or non-blocking.

interface Step {
  name?: string;
  uses?: string;
  run?: string;
  if?: unknown;
  "continue-on-error"?: unknown;
  with?: Record<string, unknown>;
  env?: Record<string, unknown>;
}
interface Job {
  needs?: unknown;
  if?: unknown;
  permissions?: unknown;
  secrets?: unknown;
  uses?: string;
  "continue-on-error"?: unknown;
  steps?: Step[];
}
interface Workflow {
  on?: Record<string, unknown>;
  permissions?: unknown;
  jobs?: Record<string, Job>;
}
interface Loaded {
  file: string;
  text: string;
  wf: Workflow;
}

const here = path.dirname(fileURLToPath(import.meta.url));
const workflowsDir = path.resolve(here, "..", "..", ".github", "workflows");

function loadAll(): Loaded[] {
  if (!existsSync(workflowsDir)) return [];
  const files = readdirSync(workflowsDir).filter((f) => /\.ya?ml$/.test(f)).sort();
  return files.map((file) => {
    const text = readFileSync(path.join(workflowsDir, file), "utf8");
    return { file, text, wf: (parse(text) ?? {}) as Workflow };
  });
}

const all = loadAll();
// A missing ci.yml gives an empty workflow, so each test fails on its own assertion, not on a TypeError.
const ci: Workflow = all.find((w) => w.file === "ci.yml")?.wf ?? {};
const jobsOf = (wf: Workflow): Record<string, Job> => wf.jobs ?? {};
const job = (name: string): Job => jobsOf(ci)[name] ?? {};
const stepsOf = (name: string): Step[] => job(name).steps ?? [];
const allSteps = (wf: Workflow): Step[] => Object.values(jobsOf(wf)).flatMap((j) => j.steps ?? []);
const usesOf = (wf: Workflow): string[] =>
  [...Object.values(jobsOf(wf)).map((j) => j.uses), ...allSteps(wf).map((s) => s.uses)].filter(
    (u): u is string => !!u,
  );

function stringsIn(v: unknown, out: string[] = []): string[] {
  if (typeof v === "string") out.push(v);
  else if (Array.isArray(v)) v.forEach((x) => stringsIn(x, out));
  else if (v && typeof v === "object") Object.values(v).forEach((x) => stringsIn(x, out));
  return out;
}

/** Every expression that mentions `secrets`: inside ${{ }} in any string, or in a job or step `if`. */
function secretExpressions(wf: Workflow): string[] {
  const exprs = stringsIn(wf).flatMap((s) => [...s.matchAll(/\$\{\{([\s\S]*?)\}\}/g)].map((m) => m[1]));
  const ifs = [...Object.values(jobsOf(wf)).map((j) => j.if), ...allSteps(wf).map((s) => s.if)].filter(
    (x) => x !== undefined,
  );
  return [...exprs, ...ifs.map(String)].filter((e) => /\bsecrets\b/i.test(e));
}

/** Jobs and steps in ci.yml that must pass for a deploy. */
const gated = (name: string): (Job | Step)[] => [job(name), ...stepsOf(name)];

describe("the brief's checks on ci.yml", () => {
  it("has read-only contents permissions", () => {
    expect(ci.permissions).toEqual({ contents: "read" });
  });
  it("deploys only after python and web", () => {
    expect(ci.jobs?.deploy?.needs).toEqual(["python", "web"]);
  });
  it("deploys only on a push to main with PAGES_ENABLED", () => {
    expect(ci.jobs?.deploy?.if).toBe(
      "github.event_name == 'push' && github.ref == 'refs/heads/main' && vars.PAGES_ENABLED == 'true'",
    );
  });
  it("gives deploy exactly pages and id-token write access", () => {
    expect(ci.jobs?.deploy?.permissions).toEqual({ pages: "write", "id-token": "write" });
  });
  it("has no pull_request_target and no secrets. text", () => {
    const allText = all.map((w) => w.text).join("\n");
    expect(allText).not.toMatch(/pull_request_target|secrets\./);
  });
  it("pins every action to a full commit hash", () => {
    const allUses = all.flatMap((w) => usesOf(w.wf));
    expect(allUses.length).toBeGreaterThan(0);
    for (const u of allUses) expect(u).toMatch(/@[0-9a-f]{40}$/);
  });
});

describe("every workflow", () => {
  it("exists: the folder has workflows, and one is ci.yml", () => {
    expect(all.length).toBeGreaterThan(0);
    expect(all.map((w) => w.file)).toContain("ci.yml");
  });

  it("has top-level permissions of exactly contents: read", () => {
    expect(all.length).toBeGreaterThan(0);
    for (const { file, wf } of all) expect(wf.permissions, file).toEqual({ contents: "read" });
  });

  it("gives no job its own permissions, except the deploy job in ci.yml", () => {
    expect(all.length).toBeGreaterThan(0);
    for (const { file, wf } of all)
      for (const [name, j] of Object.entries(jobsOf(wf)))
        if (!(file === "ci.yml" && name === "deploy")) expect(j.permissions, `${file} ${name}`).toBeUndefined();
  });

  it("uses actions/deploy-pages only in the deploy job in ci.yml", () => {
    expect(all.length).toBeGreaterThan(0);
    for (const { file, wf } of all)
      for (const [name, j] of Object.entries(jobsOf(wf))) {
        const uses = [j.uses, ...(j.steps ?? []).map((s) => s.uses)].filter((u): u is string => !!u);
        if (!(file === "ci.yml" && name === "deploy"))
          expect(uses.filter((u) => u.startsWith("actions/deploy-pages")), `${file} ${name}`).toEqual([]);
      }
  });

  it("never runs on pull_request_target", () => {
    expect(all.length).toBeGreaterThan(0);
    for (const { file, wf } of all) expect(Object.keys(wf.on ?? {}), file).not.toContain("pull_request_target");
  });

  it("never reads secrets in an expression, including secrets[...], toJSON(secrets) and bare if values", () => {
    expect(all.length).toBeGreaterThan(0);
    for (const { file, wf } of all) expect(secretExpressions(wf), file).toEqual([]);
  });

  it("never passes secrets to a job, including secrets: inherit", () => {
    expect(all.length).toBeGreaterThan(0);
    for (const { file, wf } of all)
      for (const [name, j] of Object.entries(jobsOf(wf))) expect(j.secrets, `${file} ${name}`).toBeUndefined();
  });

  it("puts a release tag comment after every pinned action", () => {
    expect(all.length).toBeGreaterThan(0);
    for (const { file, text } of all)
      for (const line of text.split("\n").filter((l) => /\buses:/.test(l) && !l.trim().startsWith("#")))
        expect(line, file).toMatch(/@[0-9a-f]{40}\s+#\s*v\d+\.\d+\.\d+\s*$/);
  });
});

describe("ci.yml triggers", () => {
  it("are exactly push and pull_request, with no filters", () => {
    expect(ci.on).toEqual({ push: null, pull_request: null });
  });
});

describe("ci.yml deploy job", () => {
  it("has exactly one step", () => {
    expect(stepsOf("deploy")).toHaveLength(1);
  });
  it("publishes with actions/deploy-pages (no checkout, no build)", () => {
    expect(stepsOf("deploy").map((s) => s.uses ?? "")).toEqual([expect.stringMatching(/^actions\/deploy-pages@/)]);
  });
  it("runs no shell command", () => {
    expect(stepsOf("deploy").some((s) => s.run)).toBe(false);
  });
});

describe("ci.yml python job", () => {
  const runs = (): string[] => stepsOf("python").map((s) => (s.run ?? "").trim());

  it("uses Python 3.11", () => {
    const setup = stepsOf("python").find((s) => s.uses?.startsWith("actions/setup-python@"));
    expect(String(setup?.with?.["python-version"])).toBe("3.11");
  });
  it("installs requirements-dev.txt", () => {
    expect(runs()).toContain("python -m pip install -r requirements-dev.txt");
  });
  it("installs nothing else", () => {
    expect(runs().filter((r) => /\bpip\b/.test(r))).toEqual(["python -m pip install -r requirements-dev.txt"]);
  });
  it("runs python -m pytest -q", () => {
    expect(runs()).toContain("python -m pytest -q");
  });
});

describe("ci.yml web job", () => {
  const ordered = [
    "npm ci",
    "npm run lint",
    "npm run typecheck",
    "npm run test",
    // SPEC-011 AC6 (DECISION-METRICS-E2E-SWITCHON-20261204): the test-only metrics-on site, never uploaded.
    "npm run build:metrics-on",
    // T-022 (SPEC-001 AC13): the test-only site with the scripted answer model, never uploaded.
    "npm run build:fake-model",
    "npm run build",
    "npm run check:css",
    "npx playwright install --with-deps chromium",
    "npm run e2e",
  ];
  const runs = (): string[] => stepsOf("web").map((s) => (s.run ?? "").trim());
  const indexOf = (cmd: string): number => runs().indexOf(cmd);
  const uploadAt = (): number =>
    stepsOf("web").findIndex((s) => s.uses?.startsWith("actions/upload-pages-artifact@"));

  it("uses Node 22", () => {
    const setup = stepsOf("web").find((s) => s.uses?.startsWith("actions/setup-node@"));
    expect(String(setup?.with?.["node-version"])).toBe("22");
  });
  it("runs every check, each as exactly its own command", () => {
    expect(ordered.map(indexOf)).not.toContain(-1);
  });
  it("runs the checks in the brief's order", () => {
    const at = ordered.map(indexOf);
    expect(at).toEqual([...at].sort((a, b) => a - b));
  });
  it("runs no other shell command", () => {
    expect(runs().filter((r) => r && !ordered.includes(r))).toEqual([]);
  });
  it("builds under the repository path", () => {
    expect(stepsOf("web")[indexOf("npm run build")]?.env?.NEXT_PUBLIC_BASE_PATH).toBe("/papergraph-lite");
  });
  it("builds the metrics-on test site under the repository path", () => {
    expect(stepsOf("web")[indexOf("npm run build:metrics-on")]?.env?.NEXT_PUBLIC_BASE_PATH).toBe("/papergraph-lite");
  });
  it("builds the fake-model test site under the repository path", () => {
    expect(stepsOf("web")[indexOf("npm run build:fake-model")]?.env?.NEXT_PUBLIC_BASE_PATH).toBe("/papergraph-lite");
  });
  it("uploads web/out as the Pages artifact", () => {
    expect(uploadAt()).toBeGreaterThanOrEqual(0);
    expect(stepsOf("web")[uploadAt()]?.with?.path).toBe("web/out");
  });
  it("uploads only after every check has run", () => {
    expect(uploadAt()).toBeGreaterThanOrEqual(0);
    expect(uploadAt()).toBeGreaterThan(Math.max(...ordered.map(indexOf)));
  });
});

describe("failed checks block deployment (R23)", () => {
  for (const name of ["python", "web"]) {
    it(`${name}: the job and every step have no continue-on-error and no if`, () => {
      expect(stepsOf(name).length).toBeGreaterThan(0);
      for (const x of gated(name)) {
        expect(x["continue-on-error"], `${name} ${JSON.stringify(x)}`).toBeUndefined();
        expect(x.if, `${name} ${JSON.stringify(x)}`).toBeUndefined();
      }
    });
  }
});
