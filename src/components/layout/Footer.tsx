import { Link, useLocation } from "react-router-dom";
import { trackEvent } from "../../lib/analytics";
import { CHROME_STORE_URL, GITHUB_URL } from "../../lib/links";
import { otherLanguage, type Lang } from "../../lib/i18n";
import { PROFESSIONS } from "../../lib/professions";
import { useI18n } from "../../hooks/useI18n";

interface LinkGroup {
  title: string;
  /** A path on this site, or a full address that opens in a new tab. */
  links: { to: string; label: string }[];
}

/** Each language only lists the pages that exist in it. */
const GROUPS: Record<Lang, LinkGroup[]> = {
  en: [
    {
      title: "Files",
      links: [
        { to: "/redact-pdf", label: "Redact a PDF" },
        { to: "/redact-bank-statement", label: "Redact a bank statement" },
        { to: "/redact-word-document", label: "Redact a Word document" },
        { to: "/guides/is-it-safe-to-upload-tax-documents-to-chatgpt", label: "Tax documents and AI" },
      ],
    },
    {
      title: "AI privacy",
      links: [
        { to: "/ai", label: "AI tools" },
        { to: CHROME_STORE_URL, label: "Chrome extension" },
        { to: "/home-assistant", label: "Home Assistant" },
        { to: "/teams", label: "Teams" },
      ],
    },
    {
      title: "Who it's for",
      links: PROFESSIONS.map((p) => ({ to: `/for/${p.slug}`, label: p.plural })),
    },
  ],
  de: [
    {
      title: "Dateien",
      links: [
        { to: "/de/pdf-schwaerzen", label: "PDF schwärzen" },
        { to: "/de/kontoauszug-schwaerzen", label: "Kontoauszug schwärzen" },
      ],
    },
  ],
};

// The padding makes each link tall enough to tap without spreading the list out.
const LINK = "inline-block py-1.5 text-ink-400 transition hover:text-ink-50";

function FooterLink({ to, label }: LinkGroup["links"][number]) {
  return to.startsWith("/") ? (
    <Link to={to} className={LINK}>{label}</Link>
  ) : (
    <a href={to} target="_blank" rel="noreferrer" className={LINK}>{label}</a>
  );
}

export default function Footer() {
  const { lang, t } = useI18n();
  const { pathname } = useLocation();
  // Pages without a German version still lead to the German part of the site.
  const other = otherLanguage(pathname) ?? { lang: "de" as const, path: "/de/pdf-schwaerzen" };
  const groups = GROUPS[lang];

  return (
    <footer className="border-t border-ink-800/80 text-sm">
      <div className="mx-auto max-w-6xl px-6 pb-8 pt-12 sm:pt-16">
        <div className="flex flex-col gap-10 lg:flex-row lg:justify-between lg:gap-16">
          <div className="max-w-64">
            <div className="flex items-center gap-2">
              <img
                src="/logo-96.png"
                alt=""
                className="h-6 w-6 rounded-md"
                width={24}
                height={24}
              />
              <span className="font-display text-base font-semibold tracking-tight text-ink-50">
                RemoveMyID
              </span>
            </div>
            <p className="mt-3 text-pretty leading-6 text-ink-400">
              {t("Processed on your device. Never uploaded, stored or transmitted.")}
            </p>
          </div>

          <nav
            aria-label={lang === "de" ? "Fußzeile" : "Footer"}
            className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-8 sm:flex sm:gap-x-16"
          >
            {groups.map((group) => (
              <div key={group.title}>
                <h2 className="font-medium text-ink-50">{group.title}</h2>
                <ul className="mt-2">
                  {group.links.map((link) => (
                    <li key={link.to}><FooterLink {...link} /></li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </div>

        <div className="mt-10 flex flex-wrap items-center gap-x-6 border-t border-ink-800/80 pt-4 sm:mt-12">
          <Link to="/privacy" className={LINK}>{t("Privacy")}</Link>
          <a
            href={GITHUB_URL}
            target="_blank"
            rel="noreferrer"
            onClick={() => trackEvent("github_link_clicked", { location: "footer" })}
            className={LINK}
          >
            GitHub
          </a>
          <Link
            to={other.path}
            lang={other.lang}
            hrefLang={other.lang}
            onClick={() => trackEvent("language_switched", { to: other.lang })}
            className={`${LINK} ml-auto`}
          >
            {other.lang === "de" ? "Deutsch" : "English"}
          </Link>
        </div>
      </div>
    </footer>
  );
}
