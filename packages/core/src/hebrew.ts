import type { PIICategory, PIIMatch } from "./types";
import { execAll } from "./scan";

// Hebrew names and cities. The NLP model is English-only, so without this a
// Hebrew document had no name detection at all beyond labelled fields.
//
// Lists rather than grammar: Hebrew has no capital letters to go by, and many
// names are also ordinary words (אור is "light", גיל is "age"). Those only
// count next to another name.

const words = (list: string) => list.trim().split(/\s+/);

const NAMES = words(`
  דנה נועה מיכל יעל שרה רחל רבקה לאה אסתר מרים חנה תמר רונית אורית איילת ענת עינת גלית שירלי שרון לימור
  מאיה יובל עדי הילה קרן סיגל סיון אביגיל נעמי רות דבורה יהודית שושנה אילנה טלי נטע ליאת מיטל הדס הגר מורן
  לאורה סבטלנה אירינה פאטמה יוסף יוסי משה דוד דני דניאל יצחק יעקב אברהם אהרון שמעון שמואל שלמה אליהו אלי
  מיכאל רפאל גבריאל יונתן נתן איתן עידו עומר איתי יאיר אריאל אורן רונן גלעד אסף עמית ניר עופר אבי אבנר
  בנימין ראובן יהודה יהונתן יהושע מתן תומר נדב אלון אריה זאב מנחם מרדכי חיים ברוך פנחס צבי ולדימיר מוחמד אחמד
  כהן לוי מזרחי פרץ ביטון דהן אוחיון אזולאי פרידמן מלכה עמר גבאי חדד סויסה אדרי אוחנה בוזגלו אלבז חזן
  קליין רוזנברג רוזן גולדברג גולדשטיין שפירא וייס שוורץ פישר גרינברג אשכנזי בכר סבג סויסא טולדנו אלימלך
  הורוביץ רבינוביץ זילברמן כץ פלדמן שטיינברג ברקוביץ אברהמי יוספי חורי מנסור נחמיאס סגל אבוטבול קדוש`);

/** Names that are ordinary words too. They need another name beside them. */
const AMBIGUOUS = words(`
  אור גיל טל שיר שירה ליאור גל רון רז חן נוי שחר ים אביב אביבה דקל ארז אילן רועי עדן הדר ליהי פז גיא עוז
  ברק שלום חיים רחמים ברוך אריה זאב צבי דוד קרן יובל הגר מורן אלון עמית ניר מלכה חזן קדוש שמש דיין נעים
  עומר סיון אריאל נטע תומר ענת עדי הילה`);

const CITIES = [
  "תל[ \\-]אביב(?:[ \\-]יפו)?", "ירושלים", "חיפה", "ראשון לציון", "פתח[ \\-]תקווה", "אשדוד", "נתניה",
  "באר[ \\-]שבע", "בני[ \\-]ברק", "חולון", "רמת[ \\-]גן", "אשקלון", "רחובות", "בת[ \\-]ים", "בית[ \\-]שמש", "כפר[ \\-]סבא",
  "הרצליה", "חדרה", "מודיעין", "נצרת", "רעננה", "הוד השרון", "גבעתיים", "קרית[ \\-][א-ת]{2,8}", "קריית[ \\-][א-ת]{2,8}",
  "נהריה", "טבריה", "אילת", "רמלה", "עפולה", "כרמיאל", "נס[ \\-]ציונה", "יבנה", "אור יהודה",
];

const START = "(?<![\\p{L}\\p{N}_])";
const END = "(?![\\p{L}\\p{N}_])";
/** "לדנה" (to Dana), "ומיכל" (and Michal). The prefix stays in the text. */
const PREFIX = `(?<=${START}[ובלמהשכ]{0,2})`;

const ambiguous = new Set(AMBIGUOUS);
const certain = new Set(NAMES.filter((name) => !ambiguous.has(name)));
const ANY = `(?:${[...new Set([...NAMES, ...AMBIGUOUS])].sort((a, b) => b.length - a.length).join("|")})`;
const NAME_RE = new RegExp(`${PREFIX}${ANY}(?:[ \\-]${ANY})*${END}`, "gu");
const CITY_RE = new RegExp(`${PREFIX}(?:${CITIES.join("|")})${END}`, "gu");

/** ד"ר, פרופ', עו"ד, גב' and similar, followed by one or two words. */
export const HEBREW_TITLE = `(?:ד["״]ר|דר['׳]|פרופ['׳]|פרופסור|עו["״]ד|רו["״]ח|גב['׳]|גברת|מר)`;
const TITLED_RE = new RegExp(
  `${START}${HEBREW_TITLE}[ ]((?:[א-ת][א-ת'׳\\-]+)(?:[ ][א-ת][א-ת'׳\\-]+)?)${END}`,
  "dgu"
);

function toMatch(category: PIICategory, start: number, text: string): PIIMatch {
  return { category, start, end: start + text.length, text };
}

export function findHebrewPeople(text: string): PIIMatch[] {
  const matches: PIIMatch[] = [];
  execAll(NAME_RE, text, (m) => {
    const parts = m[0].split(/[ -]/);
    if (parts.length < 2 && !certain.has(parts[0])) return false;
    matches.push(toMatch("person", m.index, m[0]));
    return true;
  });
  return matches;
}

/** Documents only: in a prompt, the word after the name is often not a surname. */
export function findTitledHebrewPeople(text: string): PIIMatch[] {
  const matches: PIIMatch[] = [];
  execAll(TITLED_RE, text, (m) => {
    const range = m.indices?.[1];
    if (!range) return false;
    matches.push(toMatch("person", range[0], m[1]));
    return true;
  });
  return matches;
}

export function findHebrewCities(text: string): PIIMatch[] {
  const matches: PIIMatch[] = [];
  execAll(CITY_RE, text, (m) => {
    matches.push(toMatch("place", m.index, m[0]));
    return true;
  });
  return matches;
}
