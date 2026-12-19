import Link from "next/link";

import { MetricsEvalLoader } from "@/components/results/metrics-eval-loader";
import { ResultsScreen } from "@/components/results/results-screen";
import { SiteHeader } from "@/components/site-header";

export default function Home() {
  return (
    <>
      <SiteHeader />
      <main className="flex w-full min-w-0 flex-1 flex-col">
        <ResultsScreen />
        <MetricsEvalLoader />
        <p className="mx-auto w-full max-w-[1360px] px-4 pb-10 text-xs text-muted-foreground sm:px-6">
          <Link href="/admin/" className="underline underline-offset-2">
            Eval scores and deploys
          </Link>
        </p>
      </main>
    </>
  );
}
