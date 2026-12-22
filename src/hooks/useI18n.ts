import { useMemo } from "react";
import { useLocation } from "react-router-dom";
import { langOf, localPath, translate, translateMessage, type Vars } from "../lib/i18n";

/** The page's language and its texts. `t` takes the English sentence. */
export function useI18n() {
  const lang = langOf(useLocation().pathname);
  return useMemo(
    () => ({
      lang,
      t: (text: string, vars?: Vars) => translate(lang, text, vars),
      /** For finished messages from the redaction code; `fallback` is used when one is unknown. */
      tMessage: (message: string, fallback = message) =>
        translateMessage(lang, message) ?? translate(lang, fallback),
      /** A category name inside a sentence. German nouns keep their capital. */
      inline: (name: string) => (lang === "en" ? name.toLowerCase() : translate(lang, name)),
      path: (path: string) => localPath(lang, path),
    }),
    [lang]
  );
}
