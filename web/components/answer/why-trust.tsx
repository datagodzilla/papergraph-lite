import Link from "next/link";

/** SPEC-036 D11: three statements that are project rules, under the answer. */
export function WhyTrust() {
  return (
    <div className="flex flex-col gap-2 rounded-xl border bg-card p-4">
      <h2 className="text-[15px] font-semibold">Why trust it</h2>
      <ul className="flex list-disc flex-col gap-1 pl-[18px] text-[13px] text-foreground-2">
        <li>Every quote cites a sentence ID from this same search.</li>
        <li>An answer that fails a check is held back, not softened.</li>
        <li>No accounts, no keys, no server: it all runs in your browser.</li>
      </ul>
      <Link href="/admin/" className="text-[13px] font-semibold text-accent-ink hover:underline">
        See the eval scores <span aria-hidden="true">→</span>
      </Link>
    </div>
  );
}
