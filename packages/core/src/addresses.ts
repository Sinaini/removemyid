import type { PIIMatch } from "./types";
import { execAll } from "./scan";

// Street addresses, by shape.
//
// The NLP place detector knows cities and countries but not streets, so
// "123 Main Street, Springfield, IL 62704" went through completely unredacted
// while the category was called "Addresses". Each pattern needs both a house
// number and a street word, because either one alone is ordinary text.

const SP = "[ \\u00A0]";
const L = "(?<![\\p{L}\\p{N}_])";
const R = "(?![\\p{L}\\p{N}_])";
/** A capitalised word: "Main", "O'Connell", "St.". */
const CAP = "\\p{Lu}[\\p{L}'’.\\-]*";

const STREET_WORDS = [
  "Street", "St", "Avenue", "Ave", "Road", "Rd", "Boulevard", "Blvd", "Lane", "Ln", "Drive", "Dr",
  "Court", "Ct", "Way", "Place", "Pl", "Terrace", "Ter", "Circle", "Cir", "Highway", "Hwy", "Parkway",
  "Pkwy", "Square", "Sq", "Close", "Crescent", "Cres", "Gardens", "Grove", "Mews", "Row", "Trail", "Alley",
];
const STREET = `(?:${[...STREET_WORDS, ...STREET_WORDS.map((w) => w.toUpperCase())].join("|")})`;

const STATE =
  "(?:A[KLRZ]|C[AOT]|D[CE]|FL|GA|HI|I[ADLN]|K[SY]|LA|M[ADEINOST]|N[CDEHJMVY]|O[HKR]|PA|RI|S[CD]|T[NX]|UT|V[AT]|W[AIVY])";
const CITY = `${CAP}(?:${SP}${CAP}){0,2}`;
const CITY_STATE_ZIP = `${CITY},?${SP}{1,2}${STATE}${SP}{1,2}\\d{5}(?:-\\d{4})?`;
const UNIT = `(?:,?${SP}(?:Apt|Apartment|Suite|Ste|Unit|Floor|Fl|APT|SUITE|STE|UNIT)\\.?${SP}?#?[A-Za-z0-9\\-]{1,6}|,?${SP}#${SP}?[A-Za-z0-9\\-]{1,6})?`;

const PATTERNS: RegExp[] = [
  // 123 Main Street, Apt 4, Springfield, IL 62704
  new RegExp(
    `${L}\\d{1,6}[A-Za-z]?(?:[\\-/]\\d{1,5}[A-Za-z]?)?${SP}(?:(?:${CAP}|\\d{1,3}(?:st|nd|rd|th|ST|ND|RD|TH))${SP}){1,4}${STREET}${R}\\.?` +
      `(?:${SP}(?:NE|NW|SE|SW|[NSEW])${R})?${UNIT}(?:(?:,${SP}?|\\r?\\n|${SP})${CITY_STATE_ZIP}${R})?`,
    "gu"
  ),
  // Springfield, IL 62704 on its own line
  new RegExp(`${L}${CITY_STATE_ZIP}${R}`, "gu"),
  new RegExp(`${L}P\\.?${SP}?O\\.?${SP}?Box${SP}#?\\d{1,7}${R}`, "giu"),
  // Hauptstraße 5, 10115 Berlin / Berliner Str. 12a
  new RegExp(
    `${L}(?:\\p{Lu}[\\p{L}\\-]*(?:straße|strasse|str\\.|weg|platz|allee|gasse)|\\p{Lu}[\\p{L}\\-]+${SP}(?:Straße|Strasse|Str\\.|Platz|Allee|Weg))` +
      `${SP}?\\d{1,4}${SP}?[a-z]?${R}(?:,?(?:${SP}|\\r?\\n)?\\d{5}${SP}\\p{Lu}[\\p{L}\\-]+)?`,
    "gu"
  ),
  // 12 bis rue de Rivoli, 75001 Paris
  new RegExp(
    `${L}\\d{1,4}(?:${SP}?(?:bis|ter))?,?${SP}(?:[Rr]ue|[Aa]venue|[Bb]oulevard|[Bb]d|[Cc]hemin|[Aa]llée|[Ii]mpasse|[Qq]uai|[Rr]oute|[Pp]lace(?=${SP}d))${SP}` +
      `(?:(?:de|du|des|la|le|les)${SP}|[ld]['’]){0,3}${CAP}(?:${SP}${CAP}){0,3}(?:,?${SP}\\d{5}${SP}${CAP})?`,
    "gu"
  ),
  // Calle de Alcalá, 45 / Avenida Diagonal 12
  new RegExp(
    `${L}(?:Calle|C/|Avenida|Avda\\.?|Paseo|Plaza|Rua)${SP}?(?:(?:de|del|la|las|los|el|da|do)${SP}){0,3}${CAP}(?:${SP}${CAP}){0,3},?${SP}(?:[Nn][º°.o]${SP}?)?\\d{1,4}${R}(?:,?${SP}\\d{5}${SP}${CAP})?`,
    "gu"
  ),
  // רחוב הרצל 12, תל אביב. A prefix letter ("ברחוב") stays in the text.
  new RegExp(
    `(?<=(?<![\\p{L}\\p{N}_])[ובלמהש]{0,3})(?:רחוב|רח['׳]|שדרות|שד['׳]|סמטת|כיכר)${SP}(?:[א-ת"״'׳\\-]+${SP}){1,3}\\d{1,4}${R}(?:/\\d{1,3})?` +
      `(?:,?${SP}(?:דירה|ד['׳])${SP}?\\d{1,3})?(?:,${SP}?[א-ת]+(?:[ \\-][א-ת]+){0,2})?`,
    "gu"
  ),
];

export function findStreetAddresses(text: string): PIIMatch[] {
  const matches: PIIMatch[] = [];
  for (const pattern of PATTERNS) {
    execAll(pattern, text, (m) => {
      matches.push({ category: "place", start: m.index, end: m.index + m[0].length, text: m[0] });
      return true;
    });
  }
  return matches;
}
