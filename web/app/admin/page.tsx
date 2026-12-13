import path from "node:path";

import type { Metadata } from "next";

import { BuildHeader, ChecksCard, DeployCard, PublicNotice } from "@/components/admin/info-cards";
import { SectionCard } from "@/components/admin/section-card";
import { buildInfo } from "@/lib/admin/build-info";
import { loadDeploys } from "@/lib/admin/deploys";
import { realGitExec } from "@/lib/admin/git";
import { loadResults } from "@/lib/admin/results";
import { buildAdminView } from "@/lib/admin/view";

export const metadata: Metadata = { title: "Admin" };

/** Static page: everything is read from committed files and git at build time (SPEC-029 D9). `next build` runs from web/. */
export default function AdminPage() {
  const root = process.cwd();
  const results = loadResults({
    dir: path.join(root, "..", "eval", "results"),
    exec: realGitExec,
    ci: process.env.GITHUB_ACTIONS === "true",
  });
  const deploys = loadDeploys(path.join(root, "..", "eval", "deploys.json"));
  const view = buildAdminView(results, buildInfo(process.env, realGitExec, new Date()), deploys);
  const [search, ...others] = view.sections;

  return (
    <main className="mx-auto flex w-full max-w-5xl min-w-0 flex-1 flex-col gap-6 p-4 sm:p-6">
      <BuildHeader header={view.header} />
      <PublicNotice />
      <SectionCard section={search} />
      <div className="grid gap-6 lg:grid-cols-2">
        {others.map((s) => (
          <SectionCard key={s.kind} section={s} />
        ))}
      </div>
      <ChecksCard checks={view.checks} />
      <DeployCard deploys={view.deploys} />
    </main>
  );
}
