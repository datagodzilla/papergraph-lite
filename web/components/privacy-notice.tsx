/** What M1 sends and to whom (SPEC-001 R17). It names no model, because M1 has none. */
export function PrivacyNotice({ id }: { id: string }) {
  return (
    <div id={id} className="flex flex-col gap-1 text-xs text-muted-foreground">
      <p>Please don&apos;t enter patient information.</p>
      <p>
        Your search terms are sent to PubMed (NCBI). The PubMed IDs of the papers found are sent to NCBI and to NIH
        iCite, for citation counts. Each service can see your IP address. If you edit the query, it is sent to PubMed
        exactly as written.
      </p>
    </div>
  );
}
