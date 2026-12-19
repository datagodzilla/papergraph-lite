/** The paper's PubMed page. Its own module so the card and its client-side actions can share it (SPEC-037). */
export function pubmedUrl(pmid: string): string {
  return `https://pubmed.ncbi.nlm.nih.gov/${encodeURIComponent(pmid)}/`;
}

/** A DOI as a doi.org link the visitor follows; the page itself fetches nothing from it (SPEC-037 D4). */
export function doiUrl(doi: string): string {
  return `https://doi.org/${encodeURI(doi)}`;
}
