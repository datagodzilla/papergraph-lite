import { SHOW_ANSWER, SHOW_MEDCPT, SHOW_METRICS } from "@/lib/config";
import type { GitExec } from "./types";

export interface BuildInfo {
  commit: string;
  builtAt: string;
  /** "deploy" is a push to main in CI; "ci-not-deploy" is any other CI build; "local" is a build on a machine. */
  kind: "deploy" | "ci-not-deploy" | "local";
  runUrl: string | null;
  switches: { metrics: boolean; answer: boolean; medcpt: boolean };
}

/** What this build is, from the CI environment (SPEC-029 D14). Reads git only when CI gave no commit. */
export function buildInfo(env: Record<string, string | undefined>, exec: GitExec, now: Date): BuildInfo {
  const inCi = Boolean(env.GITHUB_ACTIONS);
  const kind = !inCi
    ? "local"
    : env.GITHUB_EVENT_NAME === "push" && env.GITHUB_REF === "refs/heads/main"
      ? "deploy"
      : "ci-not-deploy";
  const commit = env.GITHUB_SHA ? env.GITHUB_SHA.slice(0, 7) : exec(["rev-parse", "--short", "HEAD"]).trim();
  const { GITHUB_SERVER_URL: server, GITHUB_REPOSITORY: repo, GITHUB_RUN_ID: run } = env;
  // M4-T4a: a missing variable gives no link rather than "undefined/…".
  const runUrl = inCi && server && repo && run ? `${server}/${repo}/actions/runs/${run}` : null;
  return {
    commit,
    builtAt: now.toISOString(),
    kind,
    runUrl,
    switches: { metrics: SHOW_METRICS, answer: SHOW_ANSWER, medcpt: SHOW_MEDCPT },
  };
}
