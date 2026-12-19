/** One abstract part. `label` is null for an unlabelled part. */
export interface AbstractPart {
  label: string | null;
  text: string;
}

/**
 * A MeSH descriptor: PubMed's UI code (for example "D006333") and its name. `major` is present, and true, only when
 * the descriptor or one of its qualifiers is a major topic (SPEC-037 D1).
 */
export interface MeshTerm {
  code: string;
  name: string;
  major?: true;
}

/** One author as PubMed lists it. A collective name goes in `last`, with empty initials. */
export interface Author {
  last: string;
  initials: string;
}

/**
 * Citation details read from the same efetch record (SPEC-037 D1). Display only: never shown to the model, the
 * answer checks or the ranking (D2). A field PubMed doesn't give is empty, never guessed.
 */
export interface Bibliographic {
  authors: Author[];
  volume: string;
  issue: string;
  pages: string;
  doi: string;
  journalAbbrev: string;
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
  /** Always set by the parser; optional so records built elsewhere (tests, fixtures) need not carry it. */
  bib?: Bibliographic;
}
