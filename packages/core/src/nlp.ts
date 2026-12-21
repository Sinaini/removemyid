import nlp from "compromise";
import type { PIICategory, PIIMatch } from "./types";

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
    const start = first.offset.start;
    let end = last.offset.start + last.offset.length;
    // compromise splits on whitespace, so in CSV-like text ("Dana Levi,dana@x.com")
    // a term can swallow the delimiter and whatever follows it. That span then
    // loses the overlap contest to the email and the surname leaks. Clip at
    // the first character that can't be part of a name or place.
    const body = /^[\p{L}\p{M}'’.\- ]*[\p{L}\p{M}]/u.exec(text.slice(start, end));
    if (!body) continue;
    end = start + body[0].length;
    results.push({
      category,
      start,
      end,
      text: text.slice(start, end),
    });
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
    if (/[,;|\t]/.test(text[i]) && i + 1 < text.length && !/\s/.test(text[i + 1])) {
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

export function findPeople(text: string): PIIMatch[] {
  return run(text, (doc) => doc.people().json({ offset: true }) as CompromiseMatch[], "person");
}

export function findPlaces(text: string): PIIMatch[] {
  return run(text, (doc) => doc.places().json({ offset: true }) as CompromiseMatch[], "place");
}
