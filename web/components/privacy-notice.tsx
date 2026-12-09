/** What the site sends and to whom (SPEC-001 R17), including where the optional answer model is downloaded from. */
export function PrivacyNotice({ id }: { id: string }) {
  return (
    <div id={id} className="flex flex-col gap-1 text-xs text-muted-foreground">
      <p>Please don&apos;t enter patient information.</p>
      <p>
        Your search terms are sent to PubMed (NCBI). The PubMed IDs of the papers found are sent to NCBI and to NIH
        iCite, for citation counts. Each service can see your IP address. If you edit the query, it is sent to PubMed
        exactly as written.
      </p>
      <p>
        The short answer is optional. Only after you click its button, the model files (about 1.8 GB) are downloaded
        from Hugging Face (huggingface.co) and GitHub (raw.githubusercontent.com), and those services can see your IP
        address. Your question, the abstracts and the answer are not sent to them. Built with Llama.
      </p>
    </div>
  );
}
