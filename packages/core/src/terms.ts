import type { PIIMatch } from "./types";
import { findLiteralMatches } from "./literal";

// Matching the user's "always hide" terms inside a vault. Three things a plain
// literal search gets wrong for smart-home prompts are handled here:
//  - names inside identifiers (`light.noa_lamp`, `person.dana_levi`),
//  - Hebrew prefix letters ("לנועה"),
//  - scraps left behind when a detector's span is wider than the term.

export interface TermMatch extends PIIMatch {
  /** The configured term, when it was found inside an identifier. */
  identifierOf?: string;
}

const escapeRegExp = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * Occurrences of `term` as a part of an identifier: `noa` in `light.noa_lamp`
 * and `device_tracker.noas_iphone`, `dana_levi` in `person.dana_levi`.
 */
function findInIdentifiers(text: string, term: string): TermMatch[] {
  const words = term.split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  if (words.length === 0) return [];
  const regex = new RegExp(
    `(?<![\\p{L}\\p{N}])${words.map(escapeRegExp).join("_")}(?=(s?)(?![\\p{L}\\p{N}]))`,
    "giu"
  );
  const matches: TermMatch[] = [];
  for (const m of text.matchAll(regex)) {
    const start = m.index;
    const end = start + m[0].length;
    const inIdentifier =
      words.length > 1 ||
      text[start - 1] === "_" ||
      text[end + m[1].length] === "_" ||
      // `person.noa`. Entity ids are lower case; "home.Noa" is a typo in prose.
      (m[0] === m[0].toLowerCase() && /[a-z0-9_]\.$/.test(text.slice(Math.max(0, start - 2), start)));
    if (inIdentifier) matches.push({ category: "manual", start, end, text: m[0], identifierOf: term });
  }
  return matches;
}

const overlaps = (a: PIIMatch, b: PIIMatch) => a.start < b.end && b.start < a.end;

/** Every occurrence of the user's terms. `detected` is what the detectors found. */
export function findTermMatches(
  text: string,
  terms: readonly string[],
  detected: readonly PIIMatch[]
): TermMatch[] {
  // An identifier-shaped part of a longer value (`noa_levi@example.com`)
  // is covered by hiding the whole value.
  const inIdentifiers = terms
    .flatMap((term) => findInIdentifiers(text, term))
    .filter((m) => !detected.some((d) => !isFuzzy(d) && d.start <= m.start && d.end >= m.end))
    // The longest term wins: `dana_levi` over `dana`.
    .sort((a, b) => b.end - b.start - (a.end - a.start))
    .filter((m, i, all) => !all.slice(0, i).some((longer) => overlaps(longer, m)));
  const literal = terms
    .flatMap((term) => findLiteralMatches(text, term, "manual", { hebrewPrefixes: true }))
    .filter((m) => !inIdentifiers.some((id) => overlaps(id, m)));
  return [...inIdentifiers, ...literal];
}

/** Name and place detection guesses its span from grammar, so its edges are unreliable. */
function isFuzzy(match: PIIMatch): boolean {
  return match.category === "person" || match.category === "place";
}

/**
 * Words that are never a leftover part of a name. Deliberately a fixed list:
 * an unknown word next to a listed name ("Noa Zilber") may be a surname, and
 * stays hidden.
 */
const ORDINARY_WORDS = new Set(
  `a an the this that these those my your his her its our their me you him them us i he she it we they
  s is are was were be been am isn aren wasn weren do does did don doesn didn has have had hasn haven
  can could would should won t re ll ve d m not no yes
  and or but if then than so as at by for from in into of off on onto out over to under up down with
  about after before near inside outside between
  who what when where why how which whose there here now yet still already just also only again
  today tonight tomorrow yesterday soon later morning evening night
  turn turned switch switched set open opened close closed lock locked unlock start started stop stopped
  dim play pause show tell ask call say said remind notify check find let get got give make go went going
  come came coming leave left leaving arrive arrived arriving enter entered live lives sleep sleeping
  hey hi hello please thanks thank ok okay
  home house away not_home unknown unavailable question answer people person user users name names
  address location zone area areas device devices entity entities state states status
  room rooms bedroom bathroom kitchen office studio living dining kids hallway garage garden balcony
  light lights lamp lamps door doors window windows blind blinds shutter shutters curtain curtains
  heater heating boiler ac fan tv speaker speakers sensor sensors camera cameras thermostat plug switches
  phone iphone ipad tablet laptop computer pc watch car bike bed desk battery temperature humidity motion
  scene scripts script automation alarm calendar`.split(/\s+/)
);

/**
 * "Is Noa home" can come back from the name detector as one person. When the
 * user listed "Noa", the term covers her name, and hiding "Is" and "home" too
 * only leaves the model with a question it can't read. Cut such spans at the
 * term and drop pieces made of ordinary words. Pieces with any other word
 * ("Cohen" in "Noa Cohen") are kept.
 */
export function trimAroundTerms(
  detected: readonly PIIMatch[],
  terms: readonly PIIMatch[],
  text: string
): PIIMatch[] {
  return detected.flatMap((match) => {
    const inside = isFuzzy(match) ? terms.filter((t) => overlaps(t, match)) : [];
    if (inside.length === 0) return [match];

    const pieces: PIIMatch[] = [];
    const keep = (start: number, end: number) => {
      const raw = text.slice(start, end);
      const words = raw.match(/[\p{L}\p{N}_]+/gu) ?? [];
      if (words.every((w) => ORDINARY_WORDS.has(w.toLowerCase()))) return;
      const lead = raw.length - raw.trimStart().length;
      const trimmed = raw.trim();
      pieces.push({ ...match, start: start + lead, end: start + lead + trimmed.length, text: trimmed });
    };
    let cursor = match.start;
    for (const term of [...inside].sort((a, b) => a.start - b.start)) {
      if (term.start > cursor) keep(cursor, term.start);
      cursor = Math.max(cursor, term.end);
    }
    if (cursor < match.end) keep(cursor, match.end);
    return pieces;
  });
}
