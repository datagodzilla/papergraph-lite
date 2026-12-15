import Link from "next/link";

import { MetricsEvalLoader } from "@/components/results/metrics-eval-loader";
import { ResultsScreen } from "@/components/results/results-screen";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-5xl min-w-0 flex-1 flex-col gap-6 p-4 sm:p-6">
      <h1 className="text-2xl font-semibold">PaperGraph Lite</h1>
      <ResultsScreen />
      <MetricsEvalLoader />
      <p className="text-xs text-muted-foreground">
        <Link href="/admin/" className="underline underline-offset-2">
          Eval scores and deploys
        </Link>
      </p>
    </main>
  );
}
