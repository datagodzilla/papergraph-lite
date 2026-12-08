/** One abstract part. `label` is null for an unlabelled part. */
export interface AbstractPart {
  label: string | null;
  text: string;
}

/** A MeSH descriptor: PubMed's UI code (for example "D006333") and its name. */
export interface MeshTerm {
  code: string;
  name: string;
}

/**
 * Where a record's title came from (SPEC-012 D6): PubMed's English `ArticleTitle`, the article's
 * `VernacularTitle` when PubMed has no English title, or a fixed message when it has neither.
 */
export type TitleSource = "article" | "vernacular" | "missing";

/** What the site keeps about one PubMed article. All text is plain text, never HTML. */
export interface PubmedRecord {
  pmid: string;
  title: string;
  titleSource: TitleSource;
  abstract: AbstractPart[];
  mesh: MeshTerm[];
  keywords: string[];
  articleTypes: string[];
  journal: string;
  year: number | null;
  retracted: boolean;
}
