import { useCallback } from "react";
import { Link, useParams } from "react-router-dom";
import type { RedactionOptions, UploadedFile } from "../../types";
import { POLICIES_CHECKED, PROVIDER_POLICIES, guideBySlug } from "../../lib/guides";
import { toolOptions } from "../../lib/toolPages";
import BeforeAfter from "../shared/BeforeAfter";
import Faq from "../shared/Faq";
import FileDropzone from "../shared/FileDropzone";
import NotFoundPage from "./NotFoundPage";

const HEADING = "text-2xl font-semibold tracking-tight text-ink-50 [text-wrap:balance]";
const LINK = "text-signal-400 underline underline-offset-2 hover:text-signal-300";

function Source({ url, label }: { url: string; label: string }) {
  return (
    <a href={url} target="_blank" rel="noreferrer" className={LINK}>
      {label}
    </a>
  );
}

function Items({ title, items }: { title: string; items: { what: string; why: string }[] }) {
  return (
    <div>
      <h3 className="font-semibold text-ink-50">{title}</h3>
      <ul className="mt-4 space-y-4">
        {items.map(({ what, why }) => (
          <li key={what} className="text-sm text-ink-300 [text-wrap:pretty]">
            <strong className="block font-semibold text-ink-100">{what}</strong> {why}
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function GuidePage({ onFile }: { onFile: (file: UploadedFile, options: RedactionOptions) => void }) {
  const guide = guideBySlug(useParams().slug);
  const start = useCallback((file: UploadedFile) => onFile(file, toolOptions({})), [onFile]);

  if (!guide) return <NotFoundPage />;

  return (
    <article className="mx-auto max-w-3xl px-6 py-16">
      <h1 className="text-4xl font-semibold tracking-tight text-ink-50 [text-wrap:balance] sm:text-5xl">
        {guide.headline[0]} <br className="hidden sm:inline" />
        {guide.headline[1]}
      </h1>
      <div className="mt-6 space-y-4 text-ink-200 [text-wrap:pretty] sm:text-lg">
        {guide.answer.map((paragraph) => (
          <p key={paragraph}>{paragraph}</p>
        ))}
      </div>
      <a
        href="#tool"
        className="mt-8 inline-flex rounded-lg bg-signal-500 px-5 py-3 text-base font-semibold text-accent-ink transition duration-300 hover:bg-signal-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-signal-400 active:scale-[0.98]"
      >
        Redact a document now
      </a>

      <section className="mt-16">
        <BeforeAfter sample={guide.sample} />
      </section>

      <section className="mt-20">
        <h2 className={HEADING}>What to hide and what to leave</h2>
        <div className="mt-8 grid gap-10 sm:grid-cols-2">
          <Items title="Hide" items={guide.hide} />
          <Items title="Leave" items={guide.keep} />
        </div>
        <p className="mt-8 rounded-2xl border border-ink-800 bg-ink-900/40 p-6 text-sm text-ink-200 [text-wrap:pretty]">
          {guide.byHand}
        </p>
      </section>

      <section className="mt-20">
        <h2 className={HEADING}>What happens to a file you upload</h2>
        <p className="mt-4 text-ink-300 [text-wrap:pretty]">
          These are the rules for personal accounts. Business and school accounts usually have stricter ones.
        </p>
        <div className="mt-8 divide-y divide-ink-800 rounded-2xl border border-ink-800">
          {PROVIDER_POLICIES.map(({ name, training, setting, kept, sources }) => (
            <div key={name} className="p-6">
              <h3 className="font-semibold text-ink-50">{name}</h3>
              <dl className="mt-3 grid gap-x-6 gap-y-2 text-sm text-ink-300 sm:grid-cols-[9rem_1fr]">
                <dt className="font-medium text-ink-100">Used for training</dt>
                <dd>{training}</dd>
                <dt className="font-medium text-ink-100">Where to stop it</dt>
                <dd>{setting}</dd>
                <dt className="font-medium text-ink-100">How long it's kept</dt>
                <dd>{kept}</dd>
                <dt className="font-medium text-ink-100">Sources</dt>
                <dd className="flex flex-wrap gap-x-4">
                  {sources.map((source) => (
                    <Source key={source.url} {...source} />
                  ))}
                </dd>
              </dl>
            </div>
          ))}
        </div>
        <p className="mt-4 text-sm text-ink-400">
          Checked {POLICIES_CHECKED}. All three make exceptions, for example for safety reviews or feedback you send.
        </p>
      </section>

      <section className="mt-20">
        <h2 className={HEADING}>{guide.note.title}</h2>
        <div className="mt-4 space-y-4 text-ink-300 [text-wrap:pretty]">
          {guide.note.body.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
          <p className="text-sm">
            <Source {...guide.note.source} />
          </p>
        </div>
      </section>

      <section className="mt-20">
        <h2 className={HEADING}>How to share it more safely</h2>
        <ol className="mt-8 space-y-6">
          {guide.steps.map(({ title, body }, i) => (
            <li key={title} className="flex gap-4">
              <span className="font-mono text-signal-400">{i + 1}</span>
              <div>
                <h3 className="font-semibold text-ink-50">{title}</h3>
                <p className="mt-1 text-sm text-ink-300 [text-wrap:pretty]">{body}</p>
              </div>
            </li>
          ))}
        </ol>
        <div id="tool" className="mt-10 scroll-mt-28">
          <FileDropzone label={guide.dropLabel} onFile={start} />
          <p className="mt-4 text-center text-sm text-ink-400">Free · No account · Open source</p>
        </div>
      </section>

      <section className="mt-20">
        <h2 className={HEADING}>Questions</h2>
        <Faq items={guide.faq} />
      </section>

      <footer className="mt-12 space-y-6 text-sm text-ink-400">
        <div>
          <h2 className="font-semibold text-ink-100">More sources</h2>
          <ul className="mt-2 space-y-1">
            {guide.sources.map((source) => (
              <li key={source.url}>
                <Source {...source} />
              </li>
            ))}
          </ul>
          <p className="mt-3">This guide is general information, not tax or legal advice.</p>
        </div>
        <ul className="space-y-2">
          {guide.related.map(({ to, label }) => (
            <li key={to}>
              <Link to={to} className={LINK}>{label}</Link>
            </li>
          ))}
        </ul>
      </footer>
    </article>
  );
}
