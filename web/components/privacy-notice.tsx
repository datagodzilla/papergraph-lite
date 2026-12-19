import { TriangleAlertIcon } from "lucide-react";

import { ALLOWED_ORIGINS, ANSWER_MODEL_DOWNLOAD_MB, answerShown } from "@/lib/config";

/** The two origins that are not model hosts; every other allowed origin serves the answer model's files. */
const SEARCH_HOSTS = ["eutils.ncbi.nlm.nih.gov", "icite.od.nih.gov"];
const MODEL_HOSTS = ALLOWED_ORIGINS.map((o) => new URL(o).hostname).filter((h) => !SEARCH_HOSTS.includes(h));
const MODEL_SIZE_GB = (ANSWER_MODEL_DOWNLOAD_MB / 1000).toFixed(1);

/**
 * What the site sends and to whom (SPEC-001 R17). Where the optional answer model is downloaded from is said only
 * when the answer is shown (SPEC-019 D3): a build without the answer never contacts the model hosts.
 */
export function PrivacyNotice({ id }: { id: string }) {
  return (
    <div id={id} className="flex flex-col gap-1 text-[13px] text-muted-foreground">
      <p className="flex items-center gap-1.5 font-semibold text-warn-ink">
        <TriangleAlertIcon aria-hidden="true" className="size-4 shrink-0" />
        Please don&apos;t enter patient information.
      </p>
      <p>
        Your search terms are sent to PubMed (NCBI). The PubMed IDs of the papers found are sent to NCBI and to NIH
        iCite, for citation counts. Each service can see your IP address. If you edit the query, it is sent to PubMed
        exactly as written.
      </p>
      {answerShown() ? (
        <p>
          The short answer is optional. Only after you click its button, the model files (about {MODEL_SIZE_GB} GB) are
          downloaded from Hugging Face and GitHub hosts ({MODEL_HOSTS.join(", ")}), and those services can see your IP
          address. Your question, the abstracts and the answer are not sent to them. Built with Llama.
        </p>
      ) : null}
    </div>
  );
}
