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
  concurrency?: unknown;
  steps?: Step[];
}
interface Workflow {
  on?: unknown;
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

/** The trigger names of a workflow, whether `on:` is a mapping, a list or a single string. */
function triggersOf(wf: Workflow): string[] {
  const on = wf.on;
  if (typeof on === "string") return [on];
  if (Array.isArray(on)) return on.map(String);
  if (on && typeof on === "object") return Object.keys(on);
  return [];
}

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
    // SPEC-029 D8: scoped to ci.yml; search-eval.yml is the one workflow allowed a secret, checked in its own describe.
    const ciText = all.find((w) => w.file === "ci.yml")?.text ?? "";
    expect(ciText.length).toBeGreaterThan(0);
    expect(ciText).not.toMatch(/pull_request_target|secrets\./);
    // D8 scoped only the secrets. text; no workflow may mention pull_request_target at all.
    expect(all.length).toBeGreaterThan(0);
    for (const { file, text } of all) expect(text, file).not.toContain("pull_request_target");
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
    for (const { file, wf } of all) expect(triggersOf(wf), file).not.toContain("pull_request_target");
  });
  it("the trigger check reads the mapping, list and string forms of on:", () => {
    const form = (yaml: string): string[] => triggersOf(parse(yaml) as Workflow);
    expect(form("on:\n  push:\n  pull_request_target:\n")).toContain("pull_request_target");
    expect(form("on: [push, pull_request_target]\n")).toContain("pull_request_target");
    expect(form("on: pull_request_target\n")).toContain("pull_request_target");
    expect(form("on: [push, pull_request]\n")).not.toContain("pull_request_target");
  });

  it("never reads secrets in an expression, including secrets[...], toJSON(secrets) and bare if values", () => {
    expect(all.length).toBeGreaterThan(0);
    // SPEC-029 D8: search-eval.yml reads exactly one secret; its own describe pins where.
    for (const { file, wf } of all)
      expect(secretExpressions(wf), file).toEqual(file === "search-eval.yml" ? [" secrets.LANGSMITH_API_KEY "] : []);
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
  it("waits for a deploy already in progress instead of failing or cancelling it (ISSUE-028)", () => {
    // Pages takes one deployment at a time; two pushes minutes apart failed with "due to in progress deployment".
    expect(ci.jobs?.deploy?.concurrency).toEqual({ group: "pages", "cancel-in-progress": false });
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

// T-022 follow-up: the scripted answer model must never reach a deployed build. Only scripts/build-fake-model.mjs sets
// NEXT_PUBLIC_TEST_FAKE_MODEL, so no workflow may set it, and only web/out is uploaded.
const FAKE_FLAG = "NEXT_PUBLIC_TEST_FAKE_MODEL";

/** Where a workflow sets the flag: any env block (workflow, job or step) or a run command that names it. */
function flagSetters(wf: Workflow & { env?: Record<string, unknown> }, flag: string = FAKE_FLAG): string[] {
  const found: string[] = [];
  if (wf.env && flag in wf.env) found.push("workflow env");
  for (const [name, j] of Object.entries(jobsOf(wf))) {
    const jobEnv = (j as Job & { env?: Record<string, unknown> }).env;
    if (jobEnv && flag in jobEnv) found.push(`job ${name} env`);
    for (const s of j.steps ?? []) {
      if (s.env && flag in s.env) found.push(`job ${name} step env`);
      if ((s.run ?? "").includes(flag)) found.push(`job ${name} step run`);
    }
  }
  return found;
}

/** The `path` of every Pages-artifact upload step in a workflow. */
function uploadPaths(wf: Workflow): string[] {
  return allSteps(wf)
    .filter((s) => s.uses?.startsWith("actions/upload-pages-artifact@"))
    .map((s) => String(s.with?.path));
}

// SPEC-017 D3: the answer-eval hook (held-back words as an attribute) must never reach a deployed build either.
const EVAL_HOOK_FLAG = "NEXT_PUBLIC_ANSWER_EVAL_HOOK";

describe("the answer-eval hook stays out of deployed builds (SPEC-017 D3)", () => {
  it("no workflow sets NEXT_PUBLIC_ANSWER_EVAL_HOOK at workflow, job or step level", () => {
    for (const { file, wf } of all) expect(flagSetters(wf, EVAL_HOOK_FLAG), file).toEqual([]);
  });
  it("only scripts/build-answers-eval.mjs sets it, and moves its build away from out/", () => {
    const script = readFileSync(path.resolve(here, "..", "scripts", "build-answers-eval.mjs"), "utf8");
    expect(script).toContain(`${EVAL_HOOK_FLAG}: "1"`);
    expect(script).toContain('renameSync("out", "out-answers-eval")');
    expect(readFileSync(path.resolve(here, "..", "scripts", "build-fake-model.mjs"), "utf8")).not.toContain(EVAL_HOOK_FLAG);
  });
  it("the guard can fail: a step that sets the flag is found", () => {
    const wf = parse(`
jobs:
  web:
    steps:
      - run: NEXT_PUBLIC_ANSWER_EVAL_HOOK=1 npm run build
`) as Workflow;
    expect(flagSetters(wf, EVAL_HOOK_FLAG)).toEqual(["job web step run"]);
  });
});

describe("the scripted answer model stays out of deployed builds", () => {
  it("no workflow sets NEXT_PUBLIC_TEST_FAKE_MODEL at workflow, job or step level", () => {
    for (const { file, wf } of all) expect(flagSetters(wf), file).toEqual([]);
  });
  it("only scripts/build-fake-model.mjs sets it", () => {
    const script = readFileSync(path.resolve(here, "..", "scripts", "build-fake-model.mjs"), "utf8");
    expect(script).toContain(`${FAKE_FLAG}: "1"`);
  });
  it("every Pages upload sends only web/out", () => {
    const paths = all.flatMap(({ wf }) => uploadPaths(wf));
    expect(paths.length).toBeGreaterThan(0);
    expect(paths).toEqual(paths.map(() => "web/out"));
  });

  // The checks above pass on today's workflow, so these prove they can fail: the same helpers on deliberately bad YAML.
  const bad = parse(`
env:
  NEXT_PUBLIC_TEST_FAKE_MODEL: "1"
jobs:
  web:
    env:
      NEXT_PUBLIC_TEST_FAKE_MODEL: "1"
    steps:
      - run: NEXT_PUBLIC_TEST_FAKE_MODEL=1 npm run build
      - env:
          NEXT_PUBLIC_TEST_FAKE_MODEL: "1"
        run: npm run build
      - uses: actions/upload-pages-artifact@v5
        with:
          path: web/out-fake-model
`) as Workflow;
  it("the flag check catches a workflow, job, step env and an inline run command", () => {
    expect(flagSetters(bad)).toEqual(["workflow env", "job web env", "job web step run", "job web step env"]);
  });
  it("the upload check catches an upload of out-fake-model", () => {
    expect(uploadPaths(bad)).toEqual(["web/out-fake-model"]);
    expect(uploadPaths(bad)).not.toEqual(["web/out"]);
  });
});

// SPEC-019 D4, D5 (ISSUE-020): the answer is shown only in the two answer test builds, never in a deployed build.
const SHOW_ANSWER_FLAG = "NEXT_PUBLIC_TEST_SHOW_ANSWER";

describe("the answer stays off deployed builds (SPEC-019)", () => {
  const script = (name: string) => readFileSync(path.resolve(here, "..", "scripts", name), "utf8");
  it("no workflow sets NEXT_PUBLIC_TEST_SHOW_ANSWER at workflow, job or step level", () => {
    for (const { file, wf } of all) expect(flagSetters(wf, SHOW_ANSWER_FLAG), file).toEqual([]);
  });
  it("the fake-model and answer-eval builds set it, and move their builds away from out/", () => {
    expect(script("build-fake-model.mjs")).toContain(`${SHOW_ANSWER_FLAG}: "1"`);
    expect(script("build-fake-model.mjs")).toContain('renameSync("out", "out-fake-model")');
    expect(script("build-answers-eval.mjs")).toContain(`${SHOW_ANSWER_FLAG}: "1"`);
    expect(script("build-answers-eval.mjs")).toContain('renameSync("out", "out-answers-eval")');
  });
  it("no other build script and no package.json script sets it", () => {
    const setters = readdirSync(path.resolve(here, "..", "scripts")).filter((f) => script(f).includes(SHOW_ANSWER_FLAG));
    // SPEC-034 D4 (T-068): check-no-test-hooks.mjs searches built files for the flag's name. It may hold the name only
    // as that one quoted search marker, so it can never set it; the two builds above stay the only setters.
    expect(setters.sort()).toEqual(["build-answers-eval.mjs", "build-fake-model.mjs", "check-no-test-hooks.mjs"]);
    const MARKER = `"${SHOW_ANSWER_FLAG}",`;
    expect(script("check-no-test-hooks.mjs").split(MARKER).length - 1).toBe(1);
    expect(script("check-no-test-hooks.mjs").split(MARKER).join("")).not.toContain(SHOW_ANSWER_FLAG);
    const pkg = JSON.parse(readFileSync(path.resolve(here, "..", "package.json"), "utf8")) as { scripts: Record<string, string> };
    expect(Object.values(pkg.scripts).filter((cmd) => cmd.includes(SHOW_ANSWER_FLAG))).toEqual([]);
  });
  it("the results screen mounts the answer panel only through AnswerSlot (SPEC-019 D3)", () => {
    const src = readFileSync(path.resolve(here, "..", "components", "results", "results-screen.tsx"), "utf8");
    expect(src.match(/<AnswerPanel\b/g)).toHaveLength(1);
    expect(src).toMatch(/answerShown\(\) \? <AnswerPanel \{\.\.\.props\} \/> : null/);
    // Final M2 review, Important 1: the slot also passes the quote and citation callbacks (R15).
    expect(src).toContain(
      "<AnswerSlot question={question} articles={outcome.articles} onQuotes={onQuotes} onCitation={onCitation} />",
    );
  });
  it("the guard can fail: a step that sets the flag is found", () => {
    const wf = parse(`
jobs:
  web:
    steps:
      - run: NEXT_PUBLIC_TEST_SHOW_ANSWER=1 npm run build
`) as Workflow;
    expect(flagSetters(wf, SHOW_ANSWER_FLAG)).toEqual(["job web step run"]);
  });
});

// SPEC-025 D9: the MedCPT switch is shown only in the MedCPT eval build, never in a deployed build.
const MEDCPT_FLAG = "NEXT_PUBLIC_TEST_MEDCPT";

describe("the MedCPT switch stays off deployed builds (SPEC-025 D9)", () => {
  const script = (name: string) => readFileSync(path.resolve(here, "..", "scripts", name), "utf8");
  it("no workflow sets NEXT_PUBLIC_TEST_MEDCPT at workflow, job or step level", () => {
    for (const { file, wf } of all) expect(flagSetters(wf, MEDCPT_FLAG), file).toEqual([]);
  });
  it("only build-medcpt-eval.mjs sets it, and it moves its build to out-medcpt-eval/", () => {
    const setters = readdirSync(path.resolve(here, "..", "scripts")).filter((f) => script(f).includes(MEDCPT_FLAG));
    // SPEC-027 D4 (M8): check-medcpt-output.mjs reads the flag to pick its mode. It may hold the name only in that one
    // read, so it can never set it; build-medcpt-eval.mjs stays the one setter.
    expect(setters).toEqual(["build-medcpt-eval.mjs", "check-medcpt-output.mjs"]);
    const READ = `process.env.${MEDCPT_FLAG} === "1"`;
    expect(script("check-medcpt-output.mjs").split(READ).length - 1).toBe(1);
    expect(script("check-medcpt-output.mjs").split(READ).join("")).not.toContain(MEDCPT_FLAG);
    expect(script("build-medcpt-eval.mjs")).toContain(`${MEDCPT_FLAG}: "1"`);
    expect(script("build-medcpt-eval.mjs")).toContain('renameSync("out", "out-medcpt-eval")');
    const pkg = JSON.parse(readFileSync(path.resolve(here, "..", "package.json"), "utf8")) as { scripts: Record<string, string> };
    expect(Object.values(pkg.scripts).filter((cmd) => cmd.includes(MEDCPT_FLAG))).toEqual([]);
  });
});

// SPEC-031 D7 (M5 Task 6): the metric-labelling eval hook exists only in the metrics eval build, never in a deployed build.
const METRICS_EVAL_FLAG = "NEXT_PUBLIC_TEST_METRICS_EVAL";

describe("the metrics eval hook stays off deployed builds (SPEC-031 D7)", () => {
  const script = (name: string) => readFileSync(path.resolve(here, "..", "scripts", name), "utf8");
  it("no workflow sets NEXT_PUBLIC_TEST_METRICS_EVAL at workflow, job or step level", () => {
    for (const { file, wf } of all) expect(flagSetters(wf, METRICS_EVAL_FLAG), file).toEqual([]);
  });
  it("only build-metrics-eval.mjs sets it, with the real model, and it moves its build to out-metrics-eval/", () => {
    const setters = readdirSync(path.resolve(here, "..", "scripts")).filter((f) => script(f).includes(METRICS_EVAL_FLAG));
    expect(setters).toEqual(["build-metrics-eval.mjs"]);
    expect(script("build-metrics-eval.mjs")).toContain(`${METRICS_EVAL_FLAG}: "1"`);
    expect(script("build-metrics-eval.mjs")).toContain('renameSync("out", "out-metrics-eval")');
    expect(script("build-metrics-eval.mjs")).not.toContain("NEXT_PUBLIC_TEST_FAKE_MODEL");
    const pkg = JSON.parse(readFileSync(path.resolve(here, "..", "package.json"), "utf8")) as { scripts: Record<string, string> };
    expect(Object.values(pkg.scripts).filter((cmd) => cmd.includes(METRICS_EVAL_FLAG))).toEqual([]);
    expect(pkg.scripts["build:metrics-eval"]).toBe("node scripts/build-metrics-eval.mjs");
  });
  it("the guard can fail: a step that sets the flag is found", () => {
    const wf = parse(`
jobs:
  web:
    steps:
      - run: NEXT_PUBLIC_TEST_METRICS_EVAL=1 npm run build
`) as Workflow;
    expect(flagSetters(wf, METRICS_EVAL_FLAG)).toEqual(["job web step run"]);
  });
});

// SPEC-029 D11: the /admin page reads commit history, so the web job checks out full history.
describe("ci.yml checkout depth (SPEC-029 D11)", () => {
  const checkout = (name: string): Step | undefined => stepsOf(name).find((s) => s.uses?.startsWith("actions/checkout@"));
  it("the web job checks out full history for /admin commits", () => {
    expect(checkout("web")?.with?.["fetch-depth"]).toBe(0);
  });
  it("the python job's checkout doesn't", () => {
    expect(checkout("python")?.with?.["fetch-depth"]).toBeUndefined();
  });
});

// SPEC-029 D1, D3, D5, D8: the weekly live search eval is the one place a secret is read, in one step.
const SECRET = "${{ secrets.LANGSMITH_API_KEY }}";
const searchEval = all.find((w) => w.file === "search-eval.yml");
const se: Workflow = searchEval?.wf ?? {};
const seSteps = (): Step[] => jobsOf(se).search?.steps ?? [];
/** Expressions in a step's env values and run text that mention secrets. */
const stepSecretExprs = (s: Step): string[] =>
  stringsIn([s.env, s.run]).flatMap((t) => [...t.matchAll(/\$\{\{([\s\S]*?)\}\}/g)].map((m) => m[1])).filter((e) => /\bsecrets\b/i.test(e));
/** The strict guard the can-fail cases reuse: secrets only in the upload step's env, exactly one, no other leak path. */
function secretLeaks(wf: Workflow & { env?: unknown }): string[] {
  const out: string[] = [];
  if (wf.env !== undefined) out.push("workflow env");
  for (const [name, j] of Object.entries(jobsOf(wf) as Record<string, Job & { env?: unknown }>)) {
    if (j.env !== undefined) out.push(`job ${name} env`);
    if (j.secrets !== undefined) out.push(`job ${name} secrets`);
    for (const s of j.steps ?? []) {
      const n = stepSecretExprs(s).length;
      const isUpload = (s.run ?? "").trim() === "npm run eval:search:upload";
      if (isUpload ? n !== 1 : n !== 0) out.push(`job ${name} step ${s.run ?? s.uses}`);
    }
  }
  if (triggersOf(wf).some((k) => !["schedule", "workflow_dispatch"].includes(k))) out.push("extra trigger");
  return out;
}

const KEEP_IF = "${{ !cancelled() }}";
/**
 * Where search-eval.yml breaks the rule: any continue-on-error, any job or workflow if, and any step if other than
 * exactly `${{ !cancelled() }}` on the actions/upload-artifact step.
 */
function ifViolations(wf: Workflow & { if?: unknown; "continue-on-error"?: unknown }): string[] {
  const out: string[] = [];
  if (wf.if !== undefined) out.push("workflow if");
  if (wf["continue-on-error"] !== undefined) out.push("workflow continue-on-error");
  for (const [name, j] of Object.entries(jobsOf(wf))) {
    if (j.if !== undefined) out.push(`job ${name} if`);
    if (j["continue-on-error"] !== undefined) out.push(`job ${name} continue-on-error`);
    for (const s of j.steps ?? []) {
      const label = `job ${name} step ${s.run ?? s.uses}`;
      if (s["continue-on-error"] !== undefined) out.push(`${label} continue-on-error`);
      const isKeep = (s.uses ?? "").startsWith("actions/upload-artifact@");
      if (s.if !== undefined && !(isKeep && s.if === KEEP_IF)) out.push(`${label} if`);
    }
  }
  return out;
}

/** The files of the given workflows that use actions/upload-artifact. */
const artifactUsers = (list: Loaded[]): string[] =>
  list.filter((w) => usesOf(w.wf).some((u) => u.startsWith("actions/upload-artifact@"))).map((w) => w.file);

describe("search-eval.yml (SPEC-029 D1, D3, D8)", () => {
  it("exists", () => {
    expect(searchEval).toBeDefined();
  });
  it("mentions secrets. exactly once, as secrets.LANGSMITH_API_KEY", () => {
    const text = searchEval?.text ?? "";
    expect(text.match(/secrets\./g)).toEqual(["secrets."]);
    expect(text).toContain(SECRET);
  });
  it("triggers are exactly schedule and workflow_dispatch, cron 0 6 * * 1", () => {
    expect(triggersOf(se).sort()).toEqual(["schedule", "workflow_dispatch"]);
    expect((se.on as { schedule?: unknown }).schedule).toEqual([{ cron: "0 6 * * 1" }]);
  });
  it("the search job stops after 15 minutes, not GitHub's 6-hour default (M4-T2e)", () => {
    expect((jobsOf(se).search as Job & { "timeout-minutes"?: unknown })["timeout-minutes"]).toBe(15);
  });
  it("has one job, search, with no permissions, if, secrets or env", () => {
    expect(Object.keys(jobsOf(se))).toEqual(["search"]);
    const j = jobsOf(se).search as Job & { env?: unknown };
    expect(j.permissions).toBeUndefined();
    expect(j.if).toBeUndefined();
    expect(j.secrets).toBeUndefined();
    expect(j.env).toBeUndefined();
    expect((se as Workflow & { env?: unknown }).env).toBeUndefined();
  });
  it("only the upload step reads the secret, in its step env", () => {
    expect(seSteps().length).toBeGreaterThan(0);
    for (const s of seSteps()) {
      const isUpload = (s.run ?? "").trim() === "npm run eval:search:upload";
      expect(stepSecretExprs(s).length, JSON.stringify(s)).toBe(isUpload ? 1 : 0);
      if (isUpload) {
        expect(s.env).toEqual({ LANGSMITH_API_KEY: SECRET });
        expect(s.run).not.toMatch(/secrets/);
      }
    }
    expect(secretLeaks(se)).toEqual([]);
  });
  it("runs exactly npm ci, npm run eval:search:weekly, npm run eval:search:upload", () => {
    expect(seSteps().filter((s) => s.run).map((s) => s.run?.trim())).toEqual([
      "npm ci",
      "npm run eval:search:weekly",
      "npm run eval:search:upload",
    ]);
  });
  it("runs its steps in the order checkout, setup-node, ci, weekly, upload, upload-artifact", () => {
    expect(seSteps().map((s) => s.uses?.split("@")[0] ?? s.run?.trim())).toEqual([
      "actions/checkout",
      "actions/setup-node",
      "npm ci",
      "npm run eval:search:weekly",
      "npm run eval:search:upload",
      "actions/upload-artifact",
    ]);
  });
  it("runs every shell step in web, and uses Node 22 with the npm cache", () => {
    for (const s of seSteps().filter((x) => x.run)) expect((s as Step & { "working-directory"?: string })["working-directory"], s.run).toBe("web");
    const setup = seSteps().find((s) => s.uses?.startsWith("actions/setup-node@"));
    expect(String(setup?.with?.["node-version"])).toBe("22");
    expect(setup?.with?.cache).toBe("npm");
    expect(setup?.with?.["cache-dependency-path"]).toBe("web/package-lock.json");
  });
  it("uploads only eval/weekly/score-search-*.json, for 90 days, failing on no files", () => {
    const ups = seSteps().filter((s) => s.uses?.startsWith("actions/upload-artifact@"));
    expect(ups).toHaveLength(1);
    expect(ups[0].with).toEqual({
      name: "score-search",
      path: "eval/weekly/score-search-*.json",
      "retention-days": 90,
      "if-no-files-found": "error",
    });
    expect(ups[0].if).toBe(KEEP_IF);
    expect(ups[0]["continue-on-error"]).toBeUndefined();
  });
  it("the only if is !cancelled() on the artifact step, and nothing has continue-on-error", () => {
    // Max's decision: a failed weekly run still keeps its score file; the keyed upload step keeps no if.
    expect(ifViolations(se)).toEqual([]);
    const withIf = seSteps().filter((s) => s.if !== undefined);
    expect(withIf).toHaveLength(1);
    expect(withIf[0].uses).toMatch(/^actions\/upload-artifact@/);
    expect(withIf[0].if).toBe(KEEP_IF);
  });
  it("checks out without persisted credentials", () => {
    const co = seSteps().find((s) => s.uses?.startsWith("actions/checkout@"));
    expect(co?.with?.["persist-credentials"]).toBe(false);
  });
  it("uses no deploy-pages and no upload-pages-artifact", () => {
    expect(usesOf(se).filter((u) => /^actions\/(deploy-pages|upload-pages-artifact)@/.test(u))).toEqual([]);
  });
  it("is the only workflow that uses actions/upload-artifact", () => {
    expect(artifactUsers(all)).toEqual(["search-eval.yml"]);
  });
  it("the only-workflow check can fail: a second workflow with upload-artifact is found", () => {
    const extra = parse(`
jobs:
  x:
    steps:
      - uses: actions/upload-artifact@v4
`) as Workflow;
    const withExtra: Loaded[] = [...all, { file: "extra.yml", text: "", wf: extra }];
    expect(artifactUsers(withExtra)).toEqual(["search-eval.yml", "extra.yml"]);
  });

  // The guards above pass on the real file, so these prove the strict guard can fail, on deliberately bad YAML.
  const wfWith = (over: { top?: string; job?: string; ci?: string; upload?: string; on?: string }): Workflow =>
    parse(`
on:
${over.on ?? "  schedule:\n    - cron: '0 6 * * 1'\n  workflow_dispatch:"}
${over.top ?? ""}
jobs:
  search:
${over.job ?? ""}
    runs-on: ubuntu-latest
    steps:
      - run: npm ci
${over.ci ?? ""}
      - run: npm run eval:search:upload
        env:
          LANGSMITH_API_KEY: \${{ secrets.LANGSMITH_API_KEY }}
${over.upload ?? ""}
`) as Workflow;
  it("the guard passes a good workflow", () => {
    expect(secretLeaks(wfWith({}))).toEqual([]);
  });
  it("the guard catches the secret at job-level env", () => {
    expect(secretLeaks(wfWith({ job: "    env:\n      K: ${{ secrets.LANGSMITH_API_KEY }}" }))).toEqual(["job search env"]);
  });
  it("the guard catches a second secret in the upload step", () => {
    expect(secretLeaks(wfWith({ upload: "          OTHER: ${{ secrets.OTHER }}" }))).toEqual([
      "job search step npm run eval:search:upload",
    ]);
  });
  it("the guard catches the secret in the npm ci step", () => {
    const leaks = secretLeaks(wfWith({ ci: "        env:\n          K: ${{ secrets.LANGSMITH_API_KEY }}" }));
    expect(leaks).toEqual(["job search step npm ci"]);
  });
  it("the guard catches an added push trigger", () => {
    expect(secretLeaks(wfWith({ on: "  schedule:\n    - cron: '0 6 * * 1'\n  push:" }))).toEqual(["extra trigger"]);
  });
  it("the guard catches secrets: inherit", () => {
    expect(secretLeaks(wfWith({ job: "    secrets: inherit" }))).toEqual(["job search secrets"]);
  });
  it("the if guard passes the planned shape and catches an if on the keyed upload step", () => {
    const good = parse(`
jobs:
  search:
    steps:
      - run: npm run eval:search:upload
      - uses: actions/upload-artifact@v4
        if: \${{ !cancelled() }}
`) as Workflow;
    expect(ifViolations(good)).toEqual([]);
    const keyed = parse(`
jobs:
  search:
    steps:
      - run: npm run eval:search:upload
        if: \${{ !cancelled() }}
      - uses: actions/upload-artifact@v4
        if: \${{ !cancelled() }}
`) as Workflow;
    expect(ifViolations(keyed)).toEqual(["job search step npm run eval:search:upload if"]);
  });
  it("the if guard catches a different expression on the artifact step, and continue-on-error", () => {
    const other = parse(`
jobs:
  search:
    steps:
      - uses: actions/upload-artifact@v4
        if: \${{ always() }}
`) as Workflow;
    expect(ifViolations(other)).toEqual(["job search step actions/upload-artifact@v4 if"]);
    const coe = parse(`
jobs:
  search:
    if: true
    steps:
      - run: npm ci
        continue-on-error: true
`) as Workflow;
    expect(ifViolations(coe)).toEqual(["job search if", "job search step npm ci continue-on-error"]);
  });
});
