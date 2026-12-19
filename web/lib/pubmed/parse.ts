import type { AbstractPart, Author, Bibliographic, MeshTerm, PubmedRecord, TitleSource } from "@/lib/types";

/** Thrown when efetch returns something that is not a well-formed PubmedArticleSet. */
export class PubmedFormatError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "PubmedFormatError";
  }
}

const YEAR = /\b(1[89]\d\d|20\d\d)\b/;

/** PubMed's ArticleTitle when an article has no English title: "[Not Available]." (SPEC-012 D5). */
const NOT_AVAILABLE = /^\[not available\]\.?$/i;

/** Shown when PubMed has neither an English nor an original-language title. */
export const MISSING_TITLE = "Title not available in English";

/** Direct children with this tag name. Never descends, so reference lists and links are not read. */
function kids(el: Element | null | undefined, tag: string): Element[] {
  if (!el) return [];
  return Array.from(el.children).filter((c) => c.tagName === tag);
}

function kid(el: Element | null | undefined, tag: string): Element | null {
  return kids(el, tag)[0] ?? null;
}

function path(el: Element | null | undefined, ...tags: string[]): Element | null {
  let cur: Element | null | undefined = el;
  for (const t of tags) cur = kid(cur, t);
  return cur ?? null;
}

/** Text of a node with markup flattened, except <sup> as "^…" and <sub> as "_…" (final M2 review, Important 3). */
function rawText(node: Node): string {
  if (node.nodeType !== 1) return node.textContent ?? "";
  const tag = (node as Element).localName.toLowerCase();
  const inner = Array.from(node.childNodes, rawText).join("");
  if (tag !== "sup" && tag !== "sub") return inner;
  const t = inner.trim();
  return t ? (tag === "sup" ? "^" : "_") + t : "";
}

/** Plain text with whitespace collapsed. Never HTML: "10<sup>9</sup>" becomes "10^9", never "109". */
function textOf(el: Element | null | undefined): string {
  return el ? rawText(el).split(/\s+/).filter(Boolean).join(" ") : "";
}

/** Python's str.capitalize: first letter upper, the rest lower. */
function capitalize(label: string): string {
  const t = label.trim();
  return t.charAt(0).toUpperCase() + t.slice(1).toLowerCase();
}

function parseYear(pubDate: Element | null): number | null {
  if (!pubDate) return null;
  for (const tag of ["Year", "MedlineDate"]) {
    const m = YEAR.exec(kid(pubDate, tag)?.textContent ?? "");
    if (m) return Number(m[1]);
  }
  return null;
}

/** The English title, else the VernacularTitle, else a fixed message, and where it came from. */
function readTitle(article: Element): { title: string; titleSource: TitleSource } {
  const title = textOf(kid(article, "ArticleTitle"));
  if (!NOT_AVAILABLE.test(title)) return { title, titleSource: "article" };
  const vernacular = textOf(kid(article, "VernacularTitle"));
  return vernacular ? { title: vernacular, titleSource: "vernacular" } : { title: MISSING_TITLE, titleSource: "missing" };
}

const isMajor = (el: Element | null): boolean => el?.getAttribute("MajorTopicYN") === "Y";

/** Authors in order; PubMed's invalid entries (ValidYN="N") are skipped, collective names kept whole. */
function readAuthors(article: Element): Author[] {
  return kids(kid(article, "AuthorList"), "Author").flatMap((a) => {
    if (a.getAttribute("ValidYN") === "N") return [];
    const last = textOf(kid(a, "LastName"));
    if (last) return [{ last, initials: textOf(kid(a, "Initials")) }];
    const collective = textOf(kid(a, "CollectiveName"));
    return collective ? [{ last: collective, initials: "" }] : [];
  });
}

/** MedlinePgn as given, else StartPage-EndPage. */
function readPages(article: Element): string {
  const pg = kid(article, "Pagination");
  const medline = textOf(kid(pg, "MedlinePgn"));
  if (medline) return medline;
  const start = textOf(kid(pg, "StartPage"));
  const end = textOf(kid(pg, "EndPage"));
  return start && end ? `${start}-${end}` : start;
}

/** A valid DOI ELocationID, else the article's own ArticleIdList (never a reference's, which sits deeper). */
function readDoi(art: Element, article: Element): string {
  const eloc = kids(article, "ELocationID").find(
    (e) => e.getAttribute("EIdType") === "doi" && e.getAttribute("ValidYN") !== "N",
  );
  if (eloc) return textOf(eloc);
  const id = kids(path(art, "PubmedData", "ArticleIdList"), "ArticleId").find((e) => e.getAttribute("IdType") === "doi");
  return textOf(id);
}

function readBib(art: Element, cit: Element, article: Element): Bibliographic {
  const issue = path(article, "Journal", "JournalIssue");
  return {
    authors: readAuthors(article),
    volume: textOf(kid(issue, "Volume")),
    issue: textOf(kid(issue, "Issue")),
    pages: readPages(article),
    doi: readDoi(art, article),
    journalAbbrev:
      textOf(path(article, "Journal", "ISOAbbreviation")) || textOf(path(cit, "MedlineJournalInfo", "MedlineTA")),
  };
}

function parseArticle(art: Element): PubmedRecord | null {
  const cit = kid(art, "MedlineCitation");
  const article = kid(cit, "Article");
  if (!cit || !article) return null;

  const abstract: AbstractPart[] = [];
  for (const t of kids(kid(article, "Abstract"), "AbstractText")) {
    const text = textOf(t);
    if (!text) continue;
    const label = t.getAttribute("Label");
    abstract.push({ label: label && label.trim() ? capitalize(label) : null, text });
  }

  const mesh = kids(kid(cit, "MeshHeadingList"), "MeshHeading").flatMap((h): MeshTerm[] => {
    const d = kid(h, "DescriptorName");
    if (!d) return [];
    const major = isMajor(d) || kids(h, "QualifierName").some(isMajor);
    return [{ code: d.getAttribute("UI") ?? "", name: textOf(d), ...(major ? { major: true as const } : {}) }];
  });

  const articleTypes = kids(kid(article, "PublicationTypeList"), "PublicationType").map(textOf);
  const retracted =
    articleTypes.includes("Retracted Publication") ||
    kids(kid(cit, "CommentsCorrectionsList"), "CommentsCorrections").some(
      (c) => c.getAttribute("RefType") === "RetractionIn",
    );

  return {
    pmid: textOf(kid(cit, "PMID")),
    ...readTitle(article),
    abstract,
    mesh,
    keywords: kids(kid(cit, "KeywordList"), "Keyword").map(textOf).filter(Boolean),
    articleTypes,
    journal: textOf(path(article, "Journal", "Title")),
    year: parseYear(path(article, "Journal", "JournalIssue", "PubDate")),
    retracted,
    bib: readBib(art, cit, article),
  };
}

/** Parse efetch XML (PubmedArticleSet) into records, in file order. Throws PubmedFormatError otherwise. */
export function parsePubmed(xml: string): PubmedRecord[] {
  const doc = new DOMParser().parseFromString(xml, "text/xml");
  const root = doc.documentElement;
  if (!root || doc.getElementsByTagName("parsererror").length > 0) {
    throw new PubmedFormatError("PubMed returned XML that could not be read");
  }
  if (root.tagName !== "PubmedArticleSet") {
    throw new PubmedFormatError(`Expected PubmedArticleSet, got ${root.tagName}`);
  }
  return kids(root, "PubmedArticle").flatMap((a) => {
    const r = parseArticle(a);
    return r ? [r] : [];
  });
}
