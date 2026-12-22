import { useMemo } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowRight, ShieldCheck } from "lucide-react";
import { createVault } from "@removemyid/core";
import { professionBySlug } from "../../lib/professions";
import NotFoundPage from "./NotFoundPage";
import { trackEvent } from "../../lib/analytics";
import { CHROME_STORE_URL } from "../../lib/links";
import Faq from "../shared/Faq";
import WaitlistForm from "../shared/WaitlistForm";

export default function ProfessionPage() {
  const { slug } = useParams();
  const profession = professionBySlug(slug);

  const seen = useMemo(() => {
    if (!profession) return "";
    return createVault({ alwaysRedact: profession.alwaysRedact }).pseudonymize(profession.sample).text;
  }, [profession]);

  if (!profession) return <NotFoundPage />;

  return (
    <div className="mx-auto max-w-4xl px-6 py-16">
      <p className="text-sm font-medium text-signal-400">For {profession.plural.toLowerCase()}</p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight text-ink-50 sm:text-5xl">{profession.headline}</h1>
      <p className="mt-5 max-w-2xl text-ink-300 sm:text-lg">{profession.subhead}</p>

      <div className="mt-10 grid gap-4 md:grid-cols-2">
        <div className="rounded-2xl border border-ink-800 bg-ink-900/40 p-5">
          <div className="text-xs font-medium uppercase tracking-wide text-ink-400">What you paste</div>
          <p className="mt-2 text-sm text-ink-200">{profession.sample}</p>
        </div>
        <div className="rounded-2xl border border-signal-500/30 bg-signal-500/5 p-5">
          <div className="text-xs font-medium uppercase tracking-wide text-ink-400">What the AI receives</div>
          <p className="mt-2 text-sm text-ink-200">
            {seen.split(/(\[[A-Z]+_\d+\])/g).map((part, i) =>
              /^\[[A-Z]+_\d+\]$/.test(part) ? (
                <mark key={i} className="rounded bg-signal-500/15 px-1 font-mono text-[0.85em] text-signal-300">{part}</mark>
              ) : (
                <span key={i}>{part}</span>
              )
            )}
          </p>
        </div>
      </div>
      <p className="mt-3 text-xs text-ink-500">
        Computed live in your browser by the same engine the extension uses.
      </p>

      <ul className="mt-10 space-y-3">
        {profession.pains.map((p) => (
          <li key={p} className="flex gap-3 text-ink-300">
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-signal-400" strokeWidth={2} />
            {p}
          </li>
        ))}
      </ul>

      <div className="mt-10 flex flex-col gap-3 sm:flex-row">
        <a
          href={CHROME_STORE_URL}
          target="_blank"
          rel="noreferrer"
          onClick={() => trackEvent("chrome_store_clicked", { location: `for-${profession.slug}` })}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-signal-500 px-6 py-3 text-sm font-medium text-accent-ink transition hover:bg-signal-400"
        >
          Add to Chrome, free <ArrowRight className="h-4 w-4" strokeWidth={2} />
        </a>
        <Link
          to="/redact"
          className="inline-flex items-center justify-center rounded-lg border border-ink-700 px-6 py-3 text-sm font-medium text-ink-100 transition hover:border-ink-500"
        >
          Redact a document now
        </Link>
      </div>
      {profession.related && (
        <ul className="mt-6 space-y-2 text-sm">
          {profession.related.map(({ to, label }) => (
            <li key={to}>
              <Link to={to} className="text-signal-400 hover:text-signal-300">{label}</Link>
            </li>
          ))}
        </ul>
      )}

      <section className="mt-16">
        <h2 className="text-2xl font-semibold tracking-tight text-ink-50">What to check yourself</h2>
        <div className="mt-6 grid gap-8 md:grid-cols-3">
          {profession.byHand.map(({ title, body }) => (
            <div key={title}>
              <h3 className="font-semibold text-ink-50">{title}</h3>
              <p className="mt-2 text-sm text-ink-300 [text-wrap:pretty]">{body}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-16">
        <h2 className="text-2xl font-semibold tracking-tight text-ink-50">Questions</h2>
        <Faq items={profession.faq} />
        <p className="mt-6 text-sm text-ink-400">General information, not legal advice. Sources:</p>
        <ul className="mt-2 space-y-1 text-sm">
          {profession.sources.map(({ label, url }) => (
            <li key={url}>
              <a href={url} target="_blank" rel="noreferrer" className="text-signal-400 hover:text-signal-300">{label}</a>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-16 rounded-2xl border border-ink-800 p-6 sm:p-8">
        <h2 className="text-lg font-semibold text-ink-50">Setting this up for your whole {profession.slug === "hr" ? "team" : "practice"}?</h2>
        <p className="mt-2 text-sm text-ink-400">
          Shared client lists, central policy and an audit log. Join the early-access list.
        </p>
        <div className="mt-5 max-w-lg">
          <WaitlistForm source={`for-${profession.slug}`} />
        </div>
      </section>
    </div>
  );
}
