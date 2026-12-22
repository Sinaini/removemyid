import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { useCallback } from "react";
import type { RedactionOptions, UploadedFile } from "../../types";
import { useI18n } from "../../hooks/useI18n";
import { TOOL_PAGES, toolOptions, type ToolPageContent, type ToolSlug } from "../../lib/toolPages";
import BeforeAfter from "../shared/BeforeAfter";
import Faq from "../shared/Faq";
import FileDropzone from "../shared/FileDropzone";
import TaglineReveal from "../shared/TaglineReveal";

const HEADING = "text-center text-2xl font-semibold tracking-tight text-ink-50 [text-wrap:balance]";

interface ToolPageProps {
  slug: ToolSlug;
  onFile: (file: UploadedFile, options: RedactionOptions) => void;
}

export default function ToolPage({ slug, onFile }: ToolPageProps) {
  const { t } = useI18n();
  const page: ToolPageContent = TOOL_PAGES[slug];
  const start = useCallback((file: UploadedFile) => onFile(file, toolOptions(page)), [onFile, page]);

  return (
    <div className="mx-auto max-w-5xl px-6 py-16">
      <section>
        <div className="mx-auto max-w-[680px] text-center">
          <h1 className="text-4xl font-semibold tracking-tight text-ink-50 [text-wrap:balance] sm:text-5xl">
            {page.headline[0]} <br className="hidden sm:inline" />
            {page.headline[1]}
          </h1>
          <p className="mt-5 text-ink-300 [text-wrap:pretty] sm:text-lg">{page.subhead}</p>
        </div>
        <div id="tool" className="mx-auto mt-10 max-w-2xl scroll-mt-28">
          <FileDropzone label={page.dropLabel} onFile={start} />
          <p className="mt-4 text-center text-sm text-ink-400">{t("Free · No account · Open source")}</p>
        </div>
      </section>

      <section className="mt-24">
        <BeforeAfter sample={page.sample} />
      </section>

      <section className="mt-24">
        <h2 className={HEADING}>{page.benefitsTitle}</h2>
        <div className="mt-10 grid gap-8 md:grid-cols-3">
          {page.benefits.map(({ title, body }) => (
            <div key={title}>
              <h3 className="font-semibold text-ink-50">{title}</h3>
              <p className="mt-2 text-sm text-ink-300 [text-wrap:pretty]">{body}</p>
            </div>
          ))}
        </div>
      </section>

      {page.readers && (
        <section className="mt-24">
          <h2 className={HEADING}>{page.readers.title}</h2>
          <p className="mt-4 text-center text-ink-300">{page.readers.intro}</p>
          <div className="mt-10 divide-y divide-ink-800 rounded-2xl border border-ink-800">
            {page.readers.items.map(({ who, keep, hide }) => (
              <div key={who} className="grid gap-4 p-6 md:grid-cols-3 md:gap-8">
                <h3 className="font-semibold text-ink-50">{who}</h3>
                <p className="text-sm text-ink-300 [text-wrap:pretty]">
                  <strong className="block font-semibold text-ink-50">{t("Keep")}</strong> {keep}
                </p>
                <p className="text-sm text-ink-300 [text-wrap:pretty]">
                  <strong className="block font-semibold text-ink-50">{t("Hide")}</strong> {hide}
                </p>
              </div>
            ))}
          </div>
          {page.readers.sources && (
            <ul className="mt-6 space-y-2 text-sm">
              {page.readers.sources.map(({ label, url }) => (
                <li key={url}>
                  <a href={url} target="_blank" rel="noreferrer" className="text-signal-400 hover:text-signal-300">{label}</a>
                </li>
              ))}
            </ul>
          )}
          {page.readers.note && <p className="mt-4 text-sm text-ink-400">{page.readers.note}</p>}
        </section>
      )}

      <section className="mt-24">
        <h2 className={HEADING}>{t("How it works")}</h2>
        <ol className="mt-10 grid gap-8 md:grid-cols-3">
          {page.steps.map(({ title, body }, i) => (
            <li key={title}>
              <span className="font-mono text-sm text-signal-400">{i + 1}</span>
              <h3 className="mt-2 font-semibold text-ink-50">{title}</h3>
              <p className="mt-2 text-sm text-ink-300 [text-wrap:pretty]">{body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="mt-24">
        <h2 className={HEADING}>{t("Questions")}</h2>
        <Faq items={page.faq} />
      </section>

      <section className="mt-32">
        <TaglineReveal text={page.tagline} />
      </section>

      <section className="mt-32 rounded-2xl border border-ink-800 bg-ink-900/40 p-8 text-center sm:p-12">
        <h2 className={HEADING}>{page.headline.join(" ")}</h2>
        <p className="mt-3 text-ink-300">{page.closing}</p>
        <a
          href="#tool"
          className="mt-6 inline-flex items-center gap-2 rounded-lg bg-signal-500 px-5 py-3 text-base font-semibold text-accent-ink transition duration-300 hover:bg-signal-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-signal-400 active:scale-[0.98]"
        >
          {t("Choose a file")} <ArrowRight className="h-4 w-4" strokeWidth={2} />
        </a>
      </section>

      <div className="mt-12 space-y-3 text-center text-sm">
        {page.related.map(({ to, label }) => (
          <p key={to}>
            <Link to={to} className="text-signal-400 hover:text-signal-300">{label}</Link>
          </p>
        ))}
        <p>
          <Link to="/ai" className="text-signal-400 hover:text-signal-300">
            {t("Using ChatGPT, Claude or Gemini? Hide names in your chats too")}
          </Link>
        </p>
      </div>
    </div>
  );
}
