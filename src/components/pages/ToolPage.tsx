import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { useCallback } from "react";
import type { RedactionOptions, UploadedFile } from "../../types";
import { TOOL_PAGES, sampleParts, toolOptions, type ToolPageContent, type ToolSlug } from "../../lib/toolPages";
import Faq from "../shared/Faq";
import FileDropzone from "../shared/FileDropzone";
import TaglineReveal from "../shared/TaglineReveal";

const HEADING = "text-center text-2xl font-semibold tracking-tight text-ink-50 [text-wrap:balance]";

/** A sheet of paper, so it stays white in both themes. */
function Sheet({ label, sample, redacted }: { label: string; sample: ToolPageContent["sample"]; redacted?: boolean }) {
  return (
    <figure>
      <figcaption className="text-sm font-medium text-ink-300">{label}</figcaption>
      <div className="mt-3 rounded-lg border border-ink-700 bg-white p-5 text-slate-900 sm:p-6">
        <p className="font-semibold">{sample.title}</p>
        <p className="mt-3 whitespace-pre-line text-sm leading-7">
          {sampleParts(sample.text).map(({ text, hidden }, i) =>
            hidden && redacted ? (
              <span key={i} role="img" aria-label="redacted" className="break-all bg-black text-black select-none">
                {"█".repeat(text.length)}
              </span>
            ) : (
              <span key={i}>{text}</span>
            )
          )}
        </p>
      </div>
    </figure>
  );
}

interface ToolPageProps {
  slug: ToolSlug;
  onFile: (file: UploadedFile, options: RedactionOptions) => void;
}

export default function ToolPage({ slug, onFile }: ToolPageProps) {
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
          <p className="mt-4 text-center text-sm text-ink-400">Free · No account · Open source</p>
        </div>
      </section>

      <section className="mt-24">
        <div className="grid gap-6 md:grid-cols-2">
          <Sheet label="Before" sample={page.sample} />
          <Sheet label="After" sample={page.sample} redacted />
        </div>
        <p className="mt-4 text-center text-sm text-ink-400">{page.sample.caption}</p>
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
                  <strong className="block font-semibold text-ink-50">Keep</strong> {keep}
                </p>
                <p className="text-sm text-ink-300 [text-wrap:pretty]">
                  <strong className="block font-semibold text-ink-50">Hide</strong> {hide}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="mt-24">
        <h2 className={HEADING}>How it works</h2>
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
        <h2 className={HEADING}>Questions</h2>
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
          Choose a file <ArrowRight className="h-4 w-4" strokeWidth={2} />
        </a>
      </section>

      <div className="mt-12 space-y-3 text-center text-sm">
        <p>
          <Link to={page.related.to} className="text-signal-400 hover:text-signal-300">{page.related.label}</Link>
        </p>
        <p>
          <Link to="/ai" className="text-signal-400 hover:text-signal-300">
            Using ChatGPT, Claude or Gemini? Hide names in your chats too
          </Link>
        </p>
      </div>
    </div>
  );
}
