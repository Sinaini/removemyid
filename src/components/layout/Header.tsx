import { Link, useLocation } from "react-router-dom";
import ThemeToggle from "./ThemeToggle";
import GithubIcon from "../shared/GithubIcon";
import { trackEvent } from "../../lib/analytics";
import { langOf, otherLanguage } from "../../lib/i18n";

interface HeaderProps {
  isLanding: boolean;
  onLogoClick: () => void;
  onGetStarted: () => void;
}

export default function Header({ isLanding, onLogoClick, onGetStarted }: HeaderProps) {
  const { pathname } = useLocation();
  const english = langOf(pathname) === "en";
  const other = otherLanguage(pathname);

  return (
    <header className="sticky top-0 z-40 border-b border-ink-800/80 bg-ink-950/70 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
        <button
          type="button"
          onClick={onLogoClick}
          className="flex items-center gap-2"
        >
          <img
            src="/logo-96.png"
            alt=""
            className="h-8 w-8 rounded-lg"
            width={32}
            height={32}
          />
          <span className="text-lg font-semibold tracking-tight text-ink-50">
            RemoveMyID
          </span>
        </button>

        <div className="flex items-center gap-4">
          <nav className="hidden items-center gap-6 text-sm text-ink-300 sm:flex">
            {english && (
              <>
                <Link to="/ai" className="transition hover:text-ink-50">AI tools</Link>
                <Link to="/teams" className="transition hover:text-ink-50">Teams</Link>
              </>
            )}
            <a
              href="https://github.com/Sinaini/removemyid"
              target="_blank"
              rel="noreferrer"
              onClick={() => trackEvent("github_link_clicked", { location: "header" })}
              aria-label="GitHub"
              className="flex items-center gap-1.5 transition hover:text-ink-50"
            >
              <GithubIcon className="h-4 w-4" />
            </a>
          </nav>

          {isLanding && (
            <a
              href="https://github.com/Sinaini/removemyid"
              target="_blank"
              rel="noreferrer"
              aria-label="View source on GitHub"
              onClick={() => trackEvent("github_link_clicked", { location: "header" })}
              className="text-ink-300 transition hover:text-ink-50 sm:hidden"
            >
              <GithubIcon className="h-5 w-5" />
            </a>
          )}

          {other && (
            <Link
              to={other.path}
              lang={other.lang}
              hrefLang={other.lang}
              onClick={() => trackEvent("language_switched", { to: other.lang })}
              className="text-sm text-ink-300 transition hover:text-ink-50"
            >
              {other.lang === "de" ? "Deutsch" : "English"}
            </Link>
          )}

          <ThemeToggle />

          {isLanding && (
            <button
              type="button"
              onClick={onGetStarted}
              className="hidden rounded-lg bg-signal-500 px-4 py-2 text-sm font-medium text-accent-ink transition hover:bg-signal-400 active:scale-[0.98] sm:block"
            >
              Redact a file
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
