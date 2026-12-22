import type { PIICategory, PIIMatch } from "./types";
import { execAll } from "./scan";
import { findTitledHebrewPeople, HEBREW_TITLE } from "./hebrew";

// Values a document labels for us: "Patient name: Xiomara Okonkwo", an "MRN:"
// line, a CSV column called "Last name", a JSON key called "date_of_birth".
//
// The label is far better evidence than the NLP model's guess, which only knows
// common English names and misses most others.
//
// Used for documents only, NOT inside a vault: Home Assistant prompts say
// "name: Living Room Light" for every device, and hiding those would leave the
// model unable to act on them.

const L = "(?<![\\p{L}\\p{N}_])";
const R = "(?![\\p{L}\\p{N}_])";
const SP = "[ \\u00A0]";
/** A bare "Name:" only counts at the start of a field, so "Product name:" is left alone. */
const FIELD_START = "(?<=^|[\\n\\r\\t|;,(>.]|\\s{2})";

const PERSON_ROLE =
  "patient|client|customer|employee|applicant|tenant|landlord|contact|beneficiary|insured|guardian|spouse|student|candidate|member|cardholder|card holder|account holder|policyholder|policy holder|emergency contact|physician|doctor|witness|father(?:'s)?|mother(?:'s)?";

const NAME_LABEL =
  `(?:${L}(?:(?:${PERSON_ROLE})${SP}(?:full${SP})?name|(?:first|last|full|middle|maiden|given|family|legal|preferred)${SP}names?|surname|` +
  `${PERSON_ROLE}|attn|signed by|prepared by|` +
  `prénom|nom de famille|nom du patient|nachname|vorname|nombre completo|nombre del paciente|apellidos?|paciente|` +
  `שם פרטי|שם משפחה|שם מלא|שם ה?(?:מטופלת?|לקוחה?|עובדת?|חולה|אב|אם|ילדה?|תלמידה?|מבוטחת?)|ה?מטופלת?|ה?לקוחה?|לכבוד|ה?רופאה?|ה?מנהלת?(?: ה?[א-ת]+)?|איש קשר(?: [א-ת]+){0,3}|אנשי קשר|על ידי|לידי)|` +
  `${FIELD_START}${SP}*(?:name|nom|nombre|שם))`;

/** Words that start the next field when a form puts several on one line. */
const NEXT_FIELD =
  "(?:date|dob|age|sex|gender|phone|tel|mobile|address|email|e-mail|id|mrn|ssn|geburtsdatum|geschlecht|alter|sexe|né|née|edad|sexo|fecha|תאריך|גיל|מין|טלפון|כתובת|ת\\.ז)";

const NAME_WORD = `(?!${NEXT_FIELD}${R})(?![\\p{L}]+${SP}?:)[\\p{L}][\\p{L}\\p{M}'’.\\-]*`;

const NAME_RE = new RegExp(
  `${NAME_LABEL}${SP}*:\\s{0,3}(?:${HEBREW_TITLE}${SP})?(${NAME_WORD}(?:,?${SP}${NAME_WORD}){0,3})`,
  "gdiu"
);

const ADDRESS_RE = new RegExp(
  `(?:${L}(?:home|street|mailing|postal|billing|shipping|residential|current)${SP}address|${FIELD_START}${SP}*(?:address|adresse|anschrift|dirección|domicilio|כתובת))` +
    `${SP}*:\\s{0,3}([^\\n\\r\\t:@]{4,120}?)(?=\\s{2,}|[\\n\\r\\t]|$|,?${SP}(?:${NEXT_FIELD}|[\\p{L}]+)${SP}?:)`,
  "gdiu"
);

const REFERENCE_RE = new RegExp(
  `${L}(?:mrn|nino|vin|tin|ein|itin|(?:medical record|patient|member|policy|insurance|claim|case|customer|client|employee|student|account|acct|subscriber|health card|tax|national insurance|chart)${SP}?(?:id|no|number|nr|num|#)|` +
    `(?:policy|claim|account|acct))\\.?${SP}*[:#]\\s{0,3}#?((?=[A-Z\\-/]*\\d)[A-Z0-9][A-Z0-9/\\-]{3,24})${R}`,
  "gdiu"
);

/**
 * German numbers are written in groups, so the value may hold spaces:
 * "Sozialversicherungsnummer: 65 170839 J 003", "Aktenzeichen 12 C 345/26".
 * A group belongs to it if it has a digit, or is one letter before a digit.
 */
const GERMAN_REFERENCE_RE = new RegExp(
  `${L}(?:steuer-?id|idnr|(?:persönliche |steuerliche )?identifikationsnummer|(?:steuer|kunden|konto|personal|mitglieds|vertrags|versicherungs|versicherten|sozialversicherungs|rentenversicherungs|krankenversicherungs|patienten|bg-?|bedarfsgemeinschafts|(?:personal)?ausweis|depot|darlehens)-?(?:nummer|nr\\.?)|personalausweis|aktenzeichen)` +
    `${SP}*:?\\s{0,3}((?=[A-Z/\\-]*\\d|[A-Z]{1,3}${SP}\\d)[A-Z0-9][A-Z0-9/.\\-]*(?:${SP}(?:[A-Z]${SP}(?=\\d)|(?=[A-Z/\\-]*\\d))[A-Z0-9/\\-]*)*)${R}`,
  "gdiu"
);

function capture(regex: RegExp, text: string, category: PIICategory, accept?: (value: string) => boolean): PIIMatch[] {
  const matches: PIIMatch[] = [];
  execAll(regex, text, (match) => {
    const range = match.indices?.[1];
    if (!range) return false;
    const value = text.slice(range[0], range[1]).replace(/[\s.,-]+$/u, "");
    if (!value || (accept && !accept(value))) return false;
    matches.push({ category, start: range[0], end: range[0] + value.length, text: value });
    return true;
  });
  return matches;
}

/**
 * A label is followed by a name only if it is written like one. The pattern is
 * case-insensitive for the label's sake, so the case is checked here: every
 * word must be capitalised, apart from particles ("van der Berg").
 */
const PARTICLES = new Set(["van", "von", "der", "den", "de", "del", "della", "di", "da", "la", "le", "bin", "ben", "al", "el"]);
function looksLikeName(value: string): boolean {
  const words = value.split(/[\s,]+/).filter(Boolean);
  return (
    words.some((w) => !PARTICLES.has(w.toLowerCase())) &&
    words.every((w) => !/^\p{Ll}/u.test(w) || PARTICLES.has(w))
  );
}

/** Trim trailing words that aren't name-like: "Dana Levi was seen" -> "Dana Levi". */
function trimToName(match: PIIMatch): PIIMatch[] {
  let value = match.text;
  while (value && !looksLikeName(value)) {
    const cut = value.replace(/[\s,]*[^\s,]+$/u, "");
    if (cut === value) return [];
    value = cut;
  }
  return value ? [{ ...match, end: match.start + value.length, text: value }] : [];
}

/** Values introduced by a label in running text. Documents only; see above. */
export function findLabelledValues(text: string): PIIMatch[] {
  return [
    ...capture(NAME_RE, text, "person").flatMap(trimToName),
    ...findTitledHebrewPeople(text),
    ...capture(ADDRESS_RE, text, "place"),
    ...capture(REFERENCE_RE, text, "accountNumber", (v) => (v.match(/\d/g) ?? []).length >= 3),
    ...capture(GERMAN_REFERENCE_RE, text, "accountNumber", (v) => (v.match(/\d/g) ?? []).length >= 3),
  ];
}

export interface FieldHint {
  category: PIICategory;
  /** Which half of a split name this is, so the halves can be treated as one person. */
  part?: "first" | "last";
  /**
   * True for a bare "name", which is as likely to be a product as a person.
   * Trust it only when the same table or object has an unambiguous personal field.
   */
  ambiguous?: boolean;
}

const FIELD_RULES: Array<[RegExp, FieldHint]> = [
  [/^(first|given|fore) ?name$|^fname$|^vorname$|^prénom$|^nombre$|^שם פרטי$/u, { category: "person", part: "first" }],
  [/^(last|family) ?name$|^lname$|^surname$|^nachname$|^nom de famille$|^apellidos?$|^שם משפחה$/u, { category: "person", part: "last" }],
  [/^(full|middle|maiden|legal|display|contact|customer|client|patient|employee|student|member|applicant|cardholder|guest|recipient|sender|owner|manager|doctor|physician) ?names?$|^(patient|cardholder|recipient|שם מלא|שם המטופל|שם הלקוח|nombre completo)$/u, { category: "person" }],
  [/^(name|names|nom|שם)$/u, { category: "person", ambiguous: true }],
  [/^((home|work|contact|customer|primary|secondary|personal) )?e ?mail( address)?$|^אימייל$|^דוא"?ל$/u, { category: "email" }],
  [/^((home|work|cell|mobile|contact|primary|secondary|office) )?(phone|telephone|tel|mobile|cell|fax)( ?(number|no))?$|^(telefon|téléphone|teléfono|טלפון|נייד)$/u, { category: "phone" }],
  [/^((home|street|mailing|billing|shipping|postal|residential) )?address( ?(line )?[12])?$|^(street|city|town|adresse|anschrift|dirección|ciudad|ville|stadt|כתובת|עיר|רחוב)$/u, { category: "place" }],
  [/^(zip|zip ?code|postal ?code|post ?code|מיקוד)$/u, { category: "postalCode" }],
  [/^(dob|birth ?date|date of birth|birthday|geburtsdatum|date de naissance|fecha de nacimiento|תאריך לידה)$/u, { category: "date" }],
  [/^(age|גיל)$/u, { category: "age" }],
  [/^(ssn|social security( number| no)?)$/u, { category: "ssn" }],
  [/^(national id|id number|national insurance( number)?|nino|tz|teudat zehut|ת"?ז|ת ז|תעודת זהות|מספר זהות)$/u, { category: "nationalId" }],
  [/^passport( ?(number|no|id))?$|^(דרכון|מספר דרכון)$/u, { category: "passport" }],
  [/^(drivers? )?licen[cs]e( ?(number|no))$/u, { category: "driversLicence" }],
  [/^iban$/u, { category: "iban" }],
  [/^((credit|debit) )?card ?(number|no)$|^credit ?card$/u, { category: "creditCard" }],
  [/^((bank )?(account|acct) ?(number|no)|mrn|medical record( number)?|(policy|member|insurance) ?(number|no|id))$/u, { category: "accountNumber" }],
  [/^(password|passwd|pwd|secret|api ?key|client secret|access token|auth token|refresh token|סיסמה)$/u, { category: "secret" }],
  [/^(ip|ip ?address)$/u, { category: "ipAddress" }],
  [/^mac ?address$/u, { category: "macAddress" }],
];

/** What a column header or object key says its values are, or null. */
export function hintForField(name: string): FieldHint | null {
  const key = name
    .replace(/(\p{Ll})(\p{Lu})/gu, "$1 $2")
    .toLowerCase()
    .replace(/['’]s\b/g, "")
    .replace(/[^\p{L}\p{N}"]+/gu, " ")
    .trim();
  return FIELD_RULES.find(([rule]) => rule.test(key))?.[1] ?? null;
}
