import { Link } from "react-router-dom";
import { PROFESSIONS } from "../../lib/professions";
import { CHROME_STORE_URL } from "../../lib/links";
import { useI18n } from "../../hooks/useI18n";

export default function Footer() {
  const { lang, t } = useI18n();
  return (
    <footer className="border-t border-ink-800/80">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-6 py-8 text-sm text-ink-400 sm:flex-row">
        <div className="flex items-center gap-2">
          <img
            src="/favicon/favicon-32x32.png"
            alt=""
            className="h-4 w-4 rounded-sm"
            width={16}
            height={16}
          />
          <span>RemoveMyID</span>
        </div>
        <nav className="flex flex-wrap justify-center gap-x-4 gap-y-1" aria-label="Guides">
          {lang === "en" && (
            <>
              <Link to="/redact-pdf" className="hover:text-ink-50">Redact a PDF</Link>
              <Link to="/redact-bank-statement" className="hover:text-ink-50">Redact a bank statement</Link>
              <Link to="/redact-word-document" className="hover:text-ink-50">Redact a Word document</Link>
              <Link to="/guides/is-it-safe-to-upload-tax-documents-to-chatgpt" className="hover:text-ink-50">Tax documents and AI</Link>
              <Link to="/ai" className="hover:text-ink-50">AI tools</Link>
              <a href={CHROME_STORE_URL} target="_blank" rel="noreferrer" className="hover:text-ink-50">Chrome extension</a>
              <Link to="/teams" className="hover:text-ink-50">Teams</Link>
              <Link to="/home-assistant" className="hover:text-ink-50">Home Assistant</Link>
            </>
          )}
          {lang === "de" && (
            <>
              <Link to="/de/pdf-schwaerzen" className="hover:text-ink-50">PDF schwärzen</Link>
              <Link to="/de/kontoauszug-schwaerzen" className="hover:text-ink-50">Kontoauszug schwärzen</Link>
            </>
          )}
          <Link to="/privacy" className="hover:text-ink-50">{t("Privacy")}</Link>
          {lang === "en" && (
            <>
              {PROFESSIONS.map((p) => (
                <Link key={p.slug} to={`/for/${p.slug}`} className="hover:text-ink-50">
                  For {p.plural.toLowerCase()}
                </Link>
              ))}
              <Link to="/de/pdf-schwaerzen" lang="de" hrefLang="de" className="hover:text-ink-50">Deutsch</Link>
              <Link to="/de/kontoauszug-schwaerzen" lang="de" hrefLang="de" className="hover:text-ink-50">Kontoauszug schwärzen</Link>
            </>
          )}
        </nav>
        <p className="text-center sm:text-right">
          {t("Processed on your device. Never uploaded, stored or transmitted.")}
        </p>
      </div>
    </footer>
  );
}
