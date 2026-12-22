import { DE } from "./de";

export type Lang = "en" | "de";
export type Vars = Record<string, string | number>;

const DICTIONARIES: Record<Exclude<Lang, "en">, Record<string, string>> = { de: DE };

/** Pages of the tool that exist in every language. */
const TRANSLATED = new Set(["/redact", "/results"]);

/** The address decides the language, so the pre-rendered page and the browser always agree. */
export const langOf = (path: string): Lang => (/^\/de(?:\/|$)/.test(path) ? "de" : "en");

const withoutLang = (path: string) => path.replace(/^\/de(?=\/|$)/, "").replace(/\/+$/, "") || "/";

/** "/redact" is "/de/redact" in German. */
export const localPath = (lang: Lang, path: string) => (lang === "en" ? path : `/${lang}${path}`);

/** The same page in the other language, or null when it only exists in one. */
export function otherLanguage(path: string): { lang: Lang; path: string } | null {
  const page = withoutLang(path);
  if (!TRANSLATED.has(page)) return null;
  const lang = langOf(path) === "en" ? "de" : "en";
  return { lang, path: localPath(lang, page) };
}

const fill = (text: string, vars: Vars) =>
  text.replace(/\{(\w+)\}/g, (whole, name: string) => (name in vars ? String(vars[name]) : whole));

/** `text` is the English sentence, which is also the key. Missing translations stay English. */
export function translate(lang: Lang, text: string, vars: Vars = {}): string {
  return fill((lang !== "en" && DICTIONARIES[lang][text]) || text, vars);
}

/** Keys with {placeholders} as patterns that read the values back out of a finished sentence. */
const patterns = new Map<Lang, [RegExp, string][]>();
function patternsFor(lang: Exclude<Lang, "en">) {
  let list = patterns.get(lang);
  if (!list) {
    list = Object.entries(DICTIONARIES[lang])
      .filter(([key]) => key.includes("{"))
      .map(([key, value]) => {
        const source = key.replace(/[.*+?^$()|[\]\\]/g, "\\$&").replace(/\{(\w+)\}/g, "(?<$1>.+?)");
        return [new RegExp(`^${source}$`, "s"), value];
      });
    patterns.set(lang, list);
  }
  return list;
}

/**
 * Translate a finished English message: a warning, an error or a progress step.
 * The redaction code doesn't know the language, and a result on screen can
 * change language afterwards. Returns null if there is no translation.
 */
export function translateMessage(lang: Lang, message: string): string | null {
  if (lang === "en") return message;
  const exact = DICTIONARIES[lang][message];
  if (exact) return exact;
  for (const [pattern, value] of patternsFor(lang)) {
    const match = pattern.exec(message);
    if (match) return fill(value, match.groups ?? {});
  }
  return null;
}
