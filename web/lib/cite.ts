import type { Author, Bibliographic, PubmedRecord } from "@/lib/types";

/**
 * Citations built by code from the fields PubMed gave (SPEC-037 D3, D6). A part PubMed doesn't give is left out,
 * never guessed. Plain text only; the styles follow AMA, APA and NLM closely but may differ in small details from a
 * reference manager's output (SPEC-037 Consequences).
 */

const EMPTY: Bibliographic = { authors: [], volume: "", issue: "", pages: "", doi: "", journalAbbrev: "" };

const bibOf = (r: PubmedRecord): Bibliographic => r.bib ?? EMPTY;

/** "Last Initials", or a collective name alone. */
const shortName = (a: Author): string => `${a.last} ${a.initials}`.trim();

/** A sentence-ending title: its own "?" or "!" is kept, a missing full stop is added. */
function titled(title: string): string {
  const t = title.trim();
  return /[.?!]$/.test(t) ? t : `${t}.`;
}

/** "2024;12(3):45-67", dropping each missing part cleanly. */
function source(year: number | null, b: Bibliographic): string {
  let s = year === null ? "" : String(year);
  if (b.volume) s += (s ? ";" : "") + b.volume;
  if (b.issue) s += `(${b.issue})`;
  if (b.pages) s += (s ? ":" : "") + b.pages;
  return s;
}

const joinParts = (parts: string[]): string => parts.filter(Boolean).join(" ");

/** The card's meta-line source, "2024;12(3):45-67", or "" when there is nothing to show (D4). */
export function sourceLine(r: PubmedRecord): string {
  return source(r.year, bibOf(r));
}

/** Every author's short name, for the author line's title attribute (D3). */
export function allAuthors(r: PubmedRecord): string {
  return bibOf(r).authors.map(shortName).join(", ");
}

/** The card's author line (D3): the first author, then "et al." when there are more. */
export function firstAuthorLine(r: PubmedRecord): string {
  const authors = bibOf(r).authors;
  if (authors.length === 0) return "";
  return authors.length > 1 ? `${shortName(authors[0])} et al.` : shortName(authors[0]);
}

/** PubMed's own (NLM) style. */
export function citeNLM(r: PubmedRecord): string {
  const b = bibOf(r);
  const src = source(r.year, b);
  return joinParts([
    b.authors.length ? `${b.authors.map(shortName).join(", ")}.` : "",
    titled(r.title),
    `${b.journalAbbrev || r.journal}.`,
    src ? `${src}.` : "",
    b.doi ? `doi: ${b.doi}.` : "",
    `PMID: ${r.pmid}.`,
  ]);
}

/** AMA style: up to 6 authors; more than 6 lists the first 3 and "et al". */
export function citeAMA(r: PubmedRecord): string {
  const b = bibOf(r);
  const names = b.authors.length > 6 ? [...b.authors.slice(0, 3).map(shortName), "et al"] : b.authors.map(shortName);
  const src = source(r.year, b);
  return joinParts([
    names.length ? `${names.join(", ")}.` : "",
    titled(r.title),
    `${b.journalAbbrev || r.journal}.`,
    src ? `${src}.` : "",
    b.doi ? `doi:${b.doi}` : "",
  ]);
}

/** "Last, A. M." for APA; a collective name stays whole. */
function apaName(a: Author): string {
  if (!a.initials) return a.last;
  return `${a.last}, ${[...a.initials].map((c) => `${c}.`).join(" ")}`;
}

function apaAuthors(authors: Author[]): string {
  const n = authors.map(apaName);
  if (n.length === 0) return "";
  if (n.length === 1) return n[0];
  if (n.length <= 20) return `${n.slice(0, -1).join(", ")}, & ${n[n.length - 1]}`;
  return `${n.slice(0, 19).join(", ")}, . . . ${n[n.length - 1]}`;
}

/** APA 7 style: with no authors the title leads, then the date. */
export function citeAPA(r: PubmedRecord): string {
  const b = bibOf(r);
  const authors = apaAuthors(b.authors);
  const date = `(${r.year === null ? "n.d." : r.year}).`;
  let src = r.journal;
  if (b.volume) src += `, ${b.volume}`;
  if (b.issue) src += `(${b.issue})`;
  if (b.pages) src += `, ${b.pages.replace("-", "–")}`;
  const lead = authors ? [`${authors.endsWith(".") ? authors : `${authors}.`}`, date, titled(r.title)] : [titled(r.title), date];
  return joinParts([...lead, `${src}.`, b.doi ? `https://doi.org/${b.doi}` : ""]);
}
