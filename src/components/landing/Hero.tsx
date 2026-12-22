import { lazy, Suspense } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, PanelTop, WifiOff } from "lucide-react";
import GithubIcon from "../shared/GithubIcon";
import { trackEvent } from "../../lib/analytics";
import { CHROME_STORE_URL } from "../../lib/links";

// The demo pulls in the NLP engine, so it loads after the hero text paints.
const AiDemo = lazy(() => import("./AiDemo"));

interface HeroProps {
  onGetStarted: () => void;
}

export default function Hero({ onGetStarted }: HeroProps) {
  return (
    <section className="relative overflow-hidden">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 -z-20 h-[500px] opacity-25"
        style={{
          backgroundImage:
            "radial-gradient(circle, var(--color-ink-500) 1px, transparent 1px)",
          backgroundSize: "28px 28px",
        }}
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[500px] bg-gradient-to-b from-transparent via-transparent to-ink-950"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[500px] bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-signal-500/10 via-transparent to-transparent"
      />

      <div className="mx-auto max-w-4xl px-6 pt-20 pb-16 text-center sm:pt-28">
        <h1 className="text-4xl font-semibold tracking-tight text-ink-50 sm:text-6xl">
          Use AI without{" "}
          <span className="text-signal-400">leaking personal data</span>
        </h1>

        <p className="mx-auto mt-5 max-w-2xl text-base text-ink-300 sm:text-lg">
          Names, emails, phone numbers and IDs are swapped for placeholders on
          your device before ChatGPT, Claude or Gemini sees them, and swapped
          back in the answer. The same engine redacts files, PDFs and scans.
          Nothing is ever uploaded.
        </p>

        <div className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link
            to="/ai"
            onClick={() => trackEvent("ai_tools_clicked", { location: "hero" })}
            className="inline-flex items-center gap-2 rounded-lg bg-signal-500 px-6 py-3 text-sm font-medium text-accent-ink shadow-lg shadow-signal-500/20 transition hover:bg-signal-400 hover:shadow-signal-400/30 active:scale-[0.98]"
          >
            Protect my AI chats
            <ArrowRight className="h-4 w-4" strokeWidth={2} />
          </Link>
          <button
            type="button"
            onClick={onGetStarted}
            className="inline-flex items-center gap-2 rounded-lg border border-ink-700 px-6 py-3 text-sm font-medium text-ink-100 transition hover:border-ink-500 active:scale-[0.98]"
          >
            Redact a file
          </button>
        </div>

        <Suspense fallback={<div className="mx-auto mt-12 h-[420px] max-w-3xl" aria-hidden />}>
          <AiDemo />
        </Suspense>

        <div className="mt-8 flex flex-col items-center gap-2">
          <div className="inline-flex items-center gap-2 rounded-full border border-ink-700 bg-ink-900/60 px-4 py-1.5 text-xs font-medium text-ink-300">
            <WifiOff className="h-3.5 w-3.5 text-signal-400" strokeWidth={2} />
            Runs on your device. There is no server to send your data to.
          </div>
          <a
            href={CHROME_STORE_URL}
            target="_blank"
            rel="noreferrer"
            onClick={() => trackEvent("chrome_store_clicked", { location: "hero" })}
            className="inline-flex items-center gap-2 rounded-full border border-ink-700 bg-ink-900/60 px-4 py-1.5 text-xs font-medium text-ink-300 transition hover:border-ink-600 hover:text-ink-50"
          >
            <PanelTop className="h-3.5 w-3.5 text-signal-400" strokeWidth={2} />
            Get the extension on the Chrome Web Store
          </a>
          <a
            href="https://github.com/Sinaini/removemyid"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 rounded-full border border-ink-700 bg-ink-900/60 px-4 py-1.5 text-xs font-medium text-ink-300 transition hover:border-ink-600 hover:text-ink-50"
          >
            <GithubIcon className="h-3.5 w-3.5 text-signal-400" />
            Open source. Read every line on GitHub
          </a>
        </div>
      </div>
    </section>
  );
}
