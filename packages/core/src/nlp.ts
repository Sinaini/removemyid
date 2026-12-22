import nlp from "compromise";
import type { PIICategory, PIIMatch } from "./types";
import { findStreetAddresses } from "./addresses";
import { findGermanPeople, followsArticle, looksGerman } from "./german";
import { findHebrewCities, findHebrewPeople } from "./hebrew";

/** Runs of text between delimiters, starting at a letter. */
const PIECE_RE = /(?<![\p{L}\p{N}@_])\p{L}[^,;|"\t\r\n:=<>(){}[\]]*/gu;

interface CompromiseTerm {
  offset: { start: number; length: number };
}

interface CompromiseMatch {
  terms: CompromiseTerm[];
}

function extractMatches(
  matches: CompromiseMatch[],
  text: string,
  category: PIICategory
): PIIMatch[] {
  const results: PIIMatch[] = [];

  for (const match of matches) {
    if (match.terms.length === 0) continue;
    const first = match.terms[0];
    const last = match.terms[match.terms.length - 1];
    const spanStart = first.offset.start;
    const spanEnd = last.offset.start + last.offset.length;
    // compromise splits on whitespace, so in CSV-like text ("Dana Levi,dana@x.com")
    // a term can swallow the delimiter and whatever follows it. That span then
    // loses the overlap contest to the email and the surname leaks. So split
    // at delimiters and line breaks, and clip each piece at the first character
    // that can't be part of a name or place. Every piece is kept: clipping to
    // the first one alone left the surname behind when a name wrapped across
    // two lines or two columns.
    for (const piece of text.slice(spanStart, spanEnd).matchAll(PIECE_RE)) {
      const body = /^[\p{L}\p{M}'’.\- ]*[\p{L}\p{M}]/u.exec(piece[0]);
      if (!body) continue;
      const rest = piece[0].slice(body[0].length);
      // Later pieces are a weaker guess, so "x" in "Levi, x@y.com" is not one.
      if (piece.index > 0 && (body[0].length < 2 || /^[\p{N}@_/\\]/u.test(rest))) continue;
      const start = spanStart + piece.index;
      results.push({ category, start, end: start + body[0].length, text: body[0] });
    }
  }

  return results;
}

/**
 * compromise only splits words on whitespace, so in a CSV row
 * ("Dana Levi,dana@x.com") "Levi,dana@x.com" is one word and the surname is
 * never recognised. Run it on a copy with a space after each delimiter, and
 * map the offsets back. `toOriginal[i]` is the index in `text` of padded[i].
 */
function padDelimiters(text: string): { padded: string; toOriginal: number[] } {
  let padded = "";
  const toOriginal: number[] = [];
  for (let i = 0; i < text.length; i++) {
    padded += text[i];
    toOriginal.push(i);
    if (/[,;|\t":=<>(){}[\]]/.test(text[i]) && i + 1 < text.length && !/\s/.test(text[i + 1])) {
      padded += " ";
      toOriginal.push(i + 1);
    }
  }
  toOriginal.push(text.length);
  return { padded, toOriginal };
}

function run(text: string, pick: (doc: ReturnType<typeof nlp>) => CompromiseMatch[], category: PIICategory): PIIMatch[] {
  const { padded, toOriginal } = padDelimiters(text);
  const matches = pick(nlp(padded)).map((m) => ({
    terms: m.terms.map((t) => {
      const start = toOriginal[t.offset.start];
      return { offset: { start, length: toOriginal[t.offset.start + t.offset.length] - start } };
    }),
  }));
  return extractMatches(matches, text, category);
}

const FOREIGN_WORDS = new Set(
  "para como este esta pour avec dans sont cette sind wird nach oder nicht eine einer".split(" ")
);
const SHORT_PLACES = new Set(["uk", "usa", "uae", "nyc"]);

/**
 * The model reads other languages as English and takes small words for names:
 * German "ist" and "den" as places, French "santé" as a person. A lone
 * lower-case word that is very short or accented is never a real find.
 */
function isForeignWord(text: string): boolean {
  if (/\s/.test(text) || text !== text.toLowerCase() || SHORT_PLACES.has(text)) return false;
  return text.length <= 3 || FOREIGN_WORDS.has(text) || /[^\x20-\x7e]/.test(text);
}

const GERMAN_TITLE_RE = /^(?:(?:Herrn?|Frau|Dr|Prof|med)(?:\.|(?![\p{L}]))\s*)+/u;

/**
 * The English model on German text. It takes nouns for names ("der Koch",
 * "der Mann") and swallows titles, so both are undone. Real names after an
 * article ("der Thomas") are found by the German rules.
 */
function correctGerman(match: PIIMatch, text: string): PIIMatch[] {
  if (!/\s/.test(match.text) && followsArticle(text, match.start)) return [];
  const title = GERMAN_TITLE_RE.exec(match.text)?.[0].length ?? 0;
  if (title === 0) return [match];
  const rest = match.text.slice(title);
  return rest ? [{ ...match, start: match.start + title, text: rest }] : [];
}

export function findPeople(text: string): PIIMatch[] {
  const german = looksGerman(text);
  const english = run(text, (doc) => doc.people().json({ offset: true }) as CompromiseMatch[], "person").filter(
    (m) => !isForeignWord(m.text)
  );
  return [
    ...findHebrewPeople(text),
    ...findGermanPeople(text, german),
    ...(german ? english.flatMap((m) => correctGerman(m, text)) : english),
  ];
}

export function findPlaces(text: string): PIIMatch[] {
  return [
    ...findStreetAddresses(text),
    ...findHebrewCities(text),
    ...run(text, (doc) => doc.places().json({ offset: true }) as CompromiseMatch[], "place").filter(
      (m) => !isForeignWord(m.text)
    ),
  ];
}
