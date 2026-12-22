import { PROFESSIONS } from "./professions";

/** The one address search engines should list. The bare domain redirects here. */
export const SITE_URL = "https://www.removemyid.com";

export interface RouteMeta {
  title: string;
  description: string;
  /** Steps of the tool and error pages: reachable, but not search results. */
  noindex?: boolean;
}

/**
 * Every page of the site. The build writes one HTML file per entry and puts the
 * indexable ones in the sitemap, so a page missing from here is a 404.
 */
export const ROUTES: Record<string, RouteMeta> = {
  "/": {
    title: "RemoveMyID: use AI without leaking personal data",
    description:
      "Use ChatGPT, Claude and Gemini without leaking personal data. Names, emails and IDs are replaced on your device and restored in the answer. Also redacts files, PDFs and images. Open source, nothing uploaded.",
  },
  "/redact-pdf": {
    title: "Redact a PDF free, no upload or sign up | RemoveMyID",
    description:
      "Black out names, emails, addresses and ID numbers in a PDF, right in your browser. The text underneath is removed, not just covered. Free, no account, works on scans.",
  },
  "/redact-bank-statement": {
    title: "Redact a bank statement free, no upload | RemoveMyID",
    description:
      "Hide account numbers, names and addresses on a bank statement before you share it with a landlord or an AI assistant. Free, and the file stays on your device.",
  },
  "/redact-word-document": {
    title: "Redact a Word document free, no upload | RemoveMyID",
    description:
      "Replace names, contact details and ID numbers in a .docx, including comments, headers and tracked changes. The file stays editable and on your device. Free.",
  },
  "/guides/is-it-safe-to-upload-tax-documents-to-chatgpt": {
    title: "Is it safe to upload tax documents to ChatGPT?",
    description:
      "Not until you hide your Social Security number and name. What to remove from a W-2, 1099 or tax return, what to leave, and how long ChatGPT, Claude and Gemini keep it.",
  },
  "/ai": {
    title: "Use AI without leaking personal data | RemoveMyID",
    description:
      "Browser extension, LLM proxy, Home Assistant add-on and MCP server that keep personal data out of ChatGPT, Claude and Gemini. Open source, runs locally.",
  },
  "/teams": {
    title: "RemoveMyID for teams: stop personal data leaking into AI",
    description:
      "Shared redaction rules, central policy and an audit log for teams using ChatGPT, Claude and Copilot. Join the waitlist.",
  },
  "/home-assistant": {
    title: "Home Assistant AI privacy add-on | RemoveMyID",
    description:
      "Use ChatGPT, Claude or Gemini with Home Assistant Assist without sending your family's names and address to the cloud. Free, open-source add-on.",
  },
  "/privacy": {
    title: "Privacy policy | RemoveMyID",
    description:
      "How RemoveMyID's website, browser extension, proxy and command-line tools handle your data: on your device, never on our servers.",
  },
  ...Object.fromEntries(
    PROFESSIONS.map((p) => [
      `/for/${p.slug}`,
      { title: `${p.headline} | RemoveMyID`, description: p.metaDescription },
    ])
  ),
  "/de/pdf-schwaerzen": {
    title: "PDF schwärzen: kostenlos und ohne Upload | RemoveMyID",
    description:
      "Namen, Anschriften und Kennnummern im PDF direkt im Browser schwärzen. Der Text darunter wird entfernt, nicht nur überdeckt. Kostenlos, ohne Anmeldung, auch für Scans.",
  },
  "/de/kontoauszug-schwaerzen": {
    title: "Kontoauszug schwärzen für Jobcenter und Vermieter | RemoveMyID",
    description:
      "Was Sie auf Kontoauszügen schwärzen dürfen und was sichtbar bleiben muss, mit kostenlosem Werkzeug. Der Kontoauszug bleibt auf Ihrem Gerät. Ohne Anmeldung.",
  },
  "/redact": {
    title: "Redact a file | RemoveMyID",
    description: "Choose a file to redact. It never leaves your browser tab.",
    noindex: true,
  },
  "/de/redact": {
    title: "Datei schwärzen | RemoveMyID",
    description: "Wählen Sie eine Datei zum Schwärzen. Sie verlässt Ihren Browser-Tab nicht.",
    noindex: true,
  },
};

export const NOT_FOUND_META: RouteMeta = {
  title: "Page not found | RemoveMyID",
  description: "This page doesn't exist.",
  noindex: true,
};

/** "/ai/" and "/ai" are the same page. */
export const normalizePath = (path: string) => path.replace(/\/+$/, "") || "/";

export function metaFor(path: string): RouteMeta {
  const key = normalizePath(path);
  if (Object.hasOwn(ROUTES, key)) return ROUTES[key];
  // Holds the user's own result, so there is nothing to pre-render or index.
  if (key === "/results") return { ...ROUTES["/redact"], title: "Your redacted file | RemoveMyID" };
  if (key === "/de/results") return { ...ROUTES["/de/redact"], title: "Ihre geschwärzte Datei | RemoveMyID" };
  return NOT_FOUND_META;
}

export const canonicalUrl = (path: string) => SITE_URL + normalizePath(path);
