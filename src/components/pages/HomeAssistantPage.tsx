import { useEffect, useRef, type ReactNode } from "react";
import { Link } from "react-router-dom";
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  Cloud,
  Code,
  Fingerprint,
  House,
  ListChecks,
  MessageSquareText,
  ShieldCheck,
  type LucideIcon,
} from "lucide-react";
import { usePageMeta } from "../../hooks/usePageMeta";
import { trackEvent } from "../../lib/analytics";

const REPO = "https://github.com/Sinaini/removemyid";
const DOCS = `${REPO}/blob/master/homeassistant/removemyid_proxy/DOCS.md`;
const ADD_REPO =
  "https://my.home-assistant.io/redirect/supervisor_add_addon_repository/?repository_url=https%3A%2F%2Fgithub.com%2FSinaini%2Fremovemyid";

function InstallButton({ where }: { where: string }) {
  return (
    <a
      href={ADD_REPO}
      target="_blank"
      rel="noreferrer"
      onClick={() => trackEvent("ha_install_clicked", { where })}
      className="inline-flex items-center gap-2 rounded-lg bg-signal-500 px-5 py-3 text-base font-semibold text-accent-ink transition duration-300 hover:bg-signal-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-signal-400 active:scale-[0.98]"
    >
      Add to Home Assistant <ArrowRight className="h-4 w-4" strokeWidth={2} />
    </a>
  );
}

function Token({ children }: { children: string }) {
  return <span className="rounded bg-signal-400/15 px-1 font-mono text-signal-300">{children}</span>;
}

/** What crosses the wire, side by side: the hero visual. */
function RequestPair() {
  return (
    <div className="grid gap-3 text-left text-sm sm:grid-cols-2">
      <div className="rounded-2xl border border-ink-800 bg-ink-900/40 p-5">
        <p className="text-xs font-medium uppercase tracking-wide text-ink-400">What Home Assistant sends</p>
        <p className="mt-3 leading-relaxed text-ink-200">
          Dana Levi and Noa live at 14 Herzl St. Dana is home, Noa left at 8:10. User asks: “Is Noa home yet?”
        </p>
      </div>
      <div className="rounded-2xl border border-signal-500/40 bg-signal-500/5 p-5">
        <p className="text-xs font-medium uppercase tracking-wide text-signal-300">What OpenAI receives</p>
        <p className="mt-3 leading-relaxed text-ink-200">
          <Token>[PERSON_1]</Token> and <Token>[TERM_1]</Token> live at <Token>[TERM_2]</Token>.{" "}
          <Token>[PERSON_1]</Token> is home, <Token>[TERM_1]</Token> left at 8:10. User asks: “Is{" "}
          <Token>[TERM_1]</Token> home yet?”
        </p>
      </div>
      <p className="text-center text-xs text-ink-400 sm:col-span-2">
        Assist answers “Noa isn't home yet. She left at 8:10.” The real name is put back before you hear it.
      </p>
    </div>
  );
}

function Stop({ icon: Icon, name, note, accent }: { icon: LucideIcon; name: string; note: string; accent?: boolean }) {
  return (
    <div className="flex shrink-0 flex-col items-center text-center lg:w-32">
      <div
        className={`flex h-16 w-16 items-center justify-center rounded-2xl ${
          accent ? "bg-signal-500 text-accent-ink" : "border border-ink-700 bg-ink-900 text-ink-200"
        }`}
      >
        <Icon className="h-8 w-8" strokeWidth={1.75} aria-hidden />
      </div>
      <p className="mt-3 text-sm font-semibold text-ink-50">{name}</p>
      <p className="mt-0.5 text-xs text-ink-400">{note}</p>
    </div>
  );
}

/** The question and the answer between two stops: down/up on phones, right/left on wider screens. */
function Exchange({ question, answer }: { question: ReactNode; answer: ReactNode }) {
  const arrow = "h-4 w-4 shrink-0 text-signal-400";
  return (
    <div className="flex min-w-0 flex-1 flex-col gap-3 text-sm text-ink-200">
      <p className="flex items-center justify-center gap-2">
        <span className="lg:whitespace-nowrap">{question}</span>
        <ArrowDown className={`${arrow} lg:-rotate-90`} strokeWidth={2} aria-hidden />
      </p>
      <p className="flex items-center justify-center gap-2">
        <ArrowUp className={`${arrow} lg:-rotate-90`} strokeWidth={2} aria-hidden />
        <span className="lg:whitespace-nowrap">{answer}</span>
      </p>
    </div>
  );
}

/** Where the swap happens: everything inside the dashed line is the user's own network. */
function NetworkDiagram() {
  return (
    <div className="mt-10 flex flex-col items-center gap-6 lg:flex-row lg:gap-4">
      <div className="relative flex w-full flex-col items-center gap-6 rounded-2xl border-2 border-dashed border-ink-600 px-5 pb-8 pt-12 lg:w-auto lg:flex-[1.6] lg:flex-row lg:gap-3">
        <p className="absolute left-5 top-4 text-xs font-medium text-ink-400">Your network</p>
        <Stop icon={House} name="Home Assistant" note="Knows your family" />
        <Exchange question="“Is Noa home yet?”" answer="“Noa is still out.”" />
        <Stop icon={Fingerprint} name="RemoveMyID" note="Swaps the names" accent />
      </div>
      <Exchange
        question={<>“Is <Token>[TERM_1]</Token> home yet?”</>}
        answer={<>“<Token>[TERM_1]</Token> is still out.”</>}
      />
      <Stop icon={Cloud} name="Cloud AI" note="Never sees “Noa”" />
    </div>
  );
}

/** Lines copied from the add-on's log on a real Home Assistant. */
const LOG_LINES = [
  ["always redact: 7 term(s), never redact: 0 term(s)", ""],
  ["POST /v1/chat/completions -> ", "pseudonymised 6 (manual=6)"],
  ["POST /v1/chat/completions -> ", "pseudonymised 7 (manual=7)"],
  ["POST /v1/chat/completions -> ", "pseudonymised 11 (manual=9, email=1, phone=1)"],
  ["POST /v1/chat/completions -> ", "pseudonymised 13 (manual=9, email=2, phone=2)"],
];

function LogPanel() {
  return (
    <figure className="mx-auto mt-10 max-w-3xl">
      <div className="rounded-2xl border border-ink-800 bg-ink-900/40 p-5 font-mono text-xs leading-relaxed text-ink-400 sm:p-6 sm:text-sm">
        {LOG_LINES.map(([request, hidden], i) => (
          <p key={i} className="mt-3 first:mt-0 sm:mt-1.5">
            {request}
            {hidden && <span className="block text-signal-300 sm:inline">{hidden}</span>}
          </p>
        ))}
      </div>
      <figcaption className="mt-3 text-center text-xs text-ink-400">
        From a real Home Assistant. “manual” counts matches from your own list.
      </figcaption>
    </figure>
  );
}

/** Large tagline whose words light up one by one as they scroll past. */
function TaglineReveal({ text }: { text: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    const words = Array.from(ref.current?.querySelectorAll<HTMLElement>("[data-word]") ?? []);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) {
      words.forEach((w) => (w.style.opacity = "1"));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          (e.target as HTMLElement).style.opacity = "1";
          io.unobserve(e.target);
        }
      },
      { rootMargin: "0px 0px -35% 0px" }
    );
    words.forEach((w) => io.observe(w));
    return () => io.disconnect();
  }, []);

  return (
    <p
      ref={ref}
      className="mx-auto max-w-[680px] text-center text-4xl font-semibold tracking-tight text-ink-50 [text-wrap:balance] sm:text-5xl"
    >
      {text.split(" ").map((word, i) => (
        <span
          key={i}
          data-word
          style={{ opacity: 0.3 }}
          className="transition-opacity duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]"
        >
          {word}{" "}
        </span>
      ))}
    </p>
  );
}

const BENEFITS = [
  {
    icon: ShieldCheck,
    title: "Your family stays in the house",
    body: "Names, your street, phone numbers and emails are swapped for placeholders before the request leaves your network.",
  },
  {
    icon: MessageSquareText,
    title: "Assist still sounds like Assist",
    body: "Answers come back with the real names in them, and device commands still reach the right lamp. Nothing to relearn.",
  },
  {
    icon: ListChecks,
    title: "You can check every request",
    body: "The add-on log shows what kind of data was hidden in each request, never the values. A stats page keeps running totals.",
  },
];

const STEPS = [
  {
    title: "Install the add-on",
    body: "One click adds the repository to your Home Assistant. Install RemoveMyID AI Privacy Proxy from the add-on store.",
  },
  {
    title: "List what must never leave",
    body: "Add everyone's names and your street under “Always hide these terms”. Emails, phone numbers and common names are caught automatically.",
  },
  {
    title: "Point your AI integration at it",
    body: "In Extended OpenAI Conversation, set the base URL to http://<your‑home‑assistant>:8787/v1. Ask Assist anything and check the log.",
  },
];

const FAQ = [
  {
    q: "Does it work with the built-in OpenAI integration?",
    a: "No. The built-in integration only talks to OpenAI's own servers and has no base URL setting. Use Extended OpenAI Conversation from the Marketplace (HACS on versions before 2026.11), or any other integration that lets you set a base URL.",
  },
  {
    q: "Which AI providers can I use?",
    a: "OpenAI, Anthropic, Google Gemini, OpenRouter, Mistral and Groq are built in, and any OpenAI-compatible server works through a custom URL.",
  },
  {
    q: "What leaves my home?",
    a: "Only the request your AI provider needs, with personal data replaced by placeholders. The proxy keeps nothing: each request is rewritten in memory and forgotten. There is no RemoveMyID server, and your API key passes straight through without being logged.",
  },
  {
    q: "Will voice commands still control my devices?",
    a: "Yes. When the model replies or calls a tool with a placeholder, the proxy puts the real value back before Home Assistant sees it, so the right device is switched.",
  },
  {
    q: "What won't it catch?",
    a: "Name detection is English only, so list names from other languages under “Always hide”. Images, audio and files pass through unchanged, unless you turn on Block attachments. Anything that must never leave the house belongs in that list.",
  },
  {
    q: "What hardware do I need?",
    a: "Home Assistant OS or a Supervised install, on a 64-bit Raspberry Pi (4 or 5), a mini PC or any other amd64 or aarch64 machine. On Container installs, run the same proxy with Docker.",
  },
  {
    q: "Is it free?",
    a: "Yes. The add-on is open source and free. You pay your AI provider as usual.",
  },
  {
    q: "I run a local model. Do I need this?",
    a: "No. If Assist uses a model running in your home, such as Ollama, your data never leaves anyway. The add-on is for cloud models.",
  },
];

const FAQ_SCHEMA = JSON.stringify({
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: FAQ.map(({ q, a }) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })),
});

export default function HomeAssistantPage() {
  usePageMeta(
    "Home Assistant AI privacy add-on | RemoveMyID",
    "Use ChatGPT, Claude or Gemini with Home Assistant Assist without sending your family's names and address to the cloud. Free, open-source add-on."
  );

  return (
    <div className="mx-auto max-w-5xl px-6 py-16">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: FAQ_SCHEMA }} />

      <section className="mx-auto max-w-[680px] text-center">
        <p className="text-sm font-medium text-signal-400">Home Assistant add-on</p>
        <h1 className="mt-3 text-4xl font-semibold tracking-tight text-ink-50 [text-wrap:balance] sm:text-5xl">
          Cloud AI for Assist,
          <br />
          without your family's names
        </h1>
        <p className="mt-5 text-ink-300 [text-wrap:pretty] sm:text-lg">
          A local proxy that swaps names, your address and who is home for placeholders before Home Assistant
          talks to OpenAI, Claude or Gemini, and puts them back in the answer.
        </p>
        <div className="mt-8 flex flex-col items-center gap-3">
          <InstallButton where="hero" />
          <p className="text-sm text-ink-400">Free and open source · Nothing stored · Runs on your Home Assistant</p>
        </div>
      </section>

      <section className="mt-16">
        <RequestPair />
      </section>

      <section className="mt-24">
        <h2 className="text-center text-2xl font-semibold tracking-tight text-ink-50">
          Every Assist request carries your household
        </h2>
        <p className="mx-auto mt-4 max-w-[680px] text-center text-ink-300 [text-wrap:pretty]">
          To answer well, Home Assistant sends the model who lives with you, who is home, your rooms and devices,
          and often your address. With a cloud model, all of that goes to the provider on every question. The
          add-on keeps it on your network.
        </p>
        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {BENEFITS.map(({ icon: Icon, title, body }) => (
            <article key={title} className="rounded-2xl border border-ink-800 bg-ink-900/40 p-6">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-signal-400/15 text-signal-400">
                <Icon className="h-5 w-5" strokeWidth={2} />
              </div>
              <h3 className="mt-4 font-semibold text-ink-50">{title}</h3>
              <p className="mt-2 text-sm text-ink-300 [text-wrap:pretty]">{body}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="mt-24">
        <h2 className="text-center text-2xl font-semibold tracking-tight text-ink-50">
          The swap happens before anything leaves home
        </h2>
        <NetworkDiagram />
      </section>

      <section className="mt-24">
        <h2 className="text-center text-2xl font-semibold tracking-tight text-ink-50">See what was hidden, request by request</h2>
        <p className="mx-auto mt-4 max-w-[680px] text-center text-ink-300 [text-wrap:pretty]">
          The add-on's log counts what it hid in each request. The values themselves are never written down.
        </p>
        <LogPanel />
      </section>

      <section className="mt-24">
        <h2 className="text-center text-2xl font-semibold tracking-tight text-ink-50">Set up in about five minutes</h2>
        <ol className="mt-10 grid gap-5 md:grid-cols-3">
          {STEPS.map(({ title, body }, i) => (
            <li key={title} className="rounded-2xl border border-ink-800 p-6">
              <span className="font-mono text-sm text-signal-400">{String(i + 1).padStart(2, "0")}</span>
              <h3 className="mt-2 font-semibold text-ink-50">{title}</h3>
              <p className="mt-2 text-sm text-ink-300 [text-wrap:pretty]">{body}</p>
            </li>
          ))}
        </ol>
        <p className="mt-6 text-center text-sm">
          <a
            href={DOCS}
            target="_blank"
            rel="noreferrer"
            onClick={() => trackEvent("ha_docs_clicked")}
            className="inline-flex items-center gap-1.5 font-medium text-signal-400 hover:text-signal-300"
          >
            Full setup guide and troubleshooting <ArrowRight className="h-3.5 w-3.5" strokeWidth={2} />
          </a>
        </p>
      </section>

      <section className="mt-24">
        <h2 className="text-center text-2xl font-semibold tracking-tight text-ink-50">Questions</h2>
        <div className="mx-auto mt-8 max-w-3xl divide-y divide-ink-800 rounded-2xl border border-ink-800">
          {FAQ.map(({ q, a }) => (
            <details key={q} className="group p-5">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium text-ink-50 focus-visible:outline-2 focus-visible:outline-signal-400">
                {q}
                <ArrowRight className="h-4 w-4 shrink-0 text-ink-400 transition-transform duration-300 group-open:rotate-90" strokeWidth={2} />
              </summary>
              <p className="mt-3 text-sm text-ink-300 [text-wrap:pretty]">{a}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="mt-32">
        <TaglineReveal text="The model hears about [PERSON_1]. You still hear about Dana." />
      </section>

      <section className="mt-32 rounded-2xl border border-ink-800 bg-ink-900/40 p-8 text-center sm:p-12">
        <h2 className="text-2xl font-semibold tracking-tight text-ink-50 [text-wrap:balance]">
          Keep your household out of the cloud's logs
        </h2>
        <p className="mx-auto mt-3 max-w-xl text-ink-300">Free, open source, and it works with the AI you already use.</p>
        <div className="mt-6 flex flex-col items-center gap-4">
          <InstallButton where="footer" />
          <a
            href={`${REPO}/tree/master/homeassistant/removemyid_proxy`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 text-sm text-ink-400 hover:text-ink-50"
          >
            <Code className="h-4 w-4" strokeWidth={2} /> View the source
          </a>
        </div>
      </section>

      <p className="mt-12 text-center text-sm text-ink-400">
        Using ChatGPT or Claude in the browser too?{" "}
        <Link to="/ai" className="text-signal-400 hover:text-signal-300">
          See the other AI privacy tools
        </Link>
      </p>
    </div>
  );
}
