/** NLM's data notice, shown in the footer of every page (SPEC-004 D2). The link is plain navigation (D3). */
export const NCBI_POLICIES_URL = "https://www.ncbi.nlm.nih.gov/home/about/policies/";

export function DataNotice() {
  return (
    <footer data-testid="data-notice" className="w-full border-t bg-card p-4 text-xs text-muted-foreground sm:px-6">
      <div className="mx-auto flex w-full max-w-[1360px] min-w-0 flex-col gap-1">
        <p>PubMed data courtesy of the U.S. National Library of Medicine.</p>
        <p>
          <a
            href={NCBI_POLICIES_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="underline underline-offset-2"
          >
            NCBI&apos;s disclaimer and copyright notice
          </a>
          . NLM and NCBI don&apos;t endorse this site.
        </p>
        <p>
          Records are fetched live from PubMed when you search. Abstracts may be under copyright held by their
          publishers or authors.
        </p>
      </div>
    </footer>
  );
}
