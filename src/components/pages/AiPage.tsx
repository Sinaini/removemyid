import { Link } from "react-router-dom";
import { PanelTop, Server, Home, Terminal, Package, ArrowRight } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { PROFESSIONS } from "../../lib/professions";
import { trackEvent } from "../../lib/analytics";
import { CHROME_STORE_URL } from "../../lib/links";

const REPO = "https://github.com/Sinaini/removemyid";

interface Tool {
  icon: LucideIcon;
  name: string;
  who: string;
  what: string;
  code?: string;
  href: string;
  cta: string;
  /** The one most visitors want, shown as a button. */
  primary?: boolean;
}

const TOOLS: Tool[] = [
  {
    icon: PanelTop,
    name: "Browser extension",
    who: "For ChatGPT, Claude, Gemini, Microsoft Copilot, Mistral Le Chat, Perplexity and DeepSeek",
    what: "Pasted text is cleaned before the chat box sees it, typed messages are checked when you hit send, and answers show the real values again. The mapping is kept in memory and forgotten when the browser closes.",
    href: CHROME_STORE_URL,
    cta: "Add to Chrome, free",
    primary: true,
  },
  {
    icon: Server,
    name: "Privacy proxy",
    who: "For developers and companies building on LLM APIs",
    what: "A drop-in base URL for OpenAI, Anthropic, Gemini, Mistral and OpenRouter. It pseudonymises requests, restores responses, handles streaming and tool calls, and keeps nothing.",
    code: "docker run -p 8787:8787 ghcr.io/sinaini/removemyid-proxy\nexport OPENAI_BASE_URL=http://localhost:8787/v1",
    href: `${REPO}/tree/master/packages/proxy`,
    cta: "Proxy docs",
  },
  {
    icon: Home,
    name: "Home Assistant add-on",
    who: "For smart homes that use a cloud model for Assist",
    what: "Keeps family names, your address and who is home out of the prompts Home Assistant sends to the cloud. Assist still answers with the real names.",
    href: "/home-assistant",
    cta: "Set up the add-on",
  },
  {
    icon: Terminal,
    name: "MCP server and CLI",
    who: "For Claude Code, Cursor and other agents",
    what: "Your agent reads customer files through read_file_redacted and only ever sees placeholders. Files it writes with write_file_restored get the real values back on disk.",
    code: "claude mcp add removemyid -- npx -y @removemyid/cli mcp --root .",
    href: `${REPO}/tree/master/packages/cli`,
    cta: "MCP docs",
  },
  {
    icon: Package,
    name: "@removemyid/core",
    who: "For building your own",
    what: "The detection engine behind everything here, as a dependency-light TypeScript library. It runs in browsers, Workers, Node and Deno, and includes the reversible vault.",
    code: 'import { createVault } from "@removemyid/core";\nconst vault = createVault();\nconst { text } = vault.pseudonymize(prompt);\nconst answer = vault.restore(await askModel(text));',
    href: `${REPO}/tree/master/packages/core`,
    cta: "Library source",
  },
];

export default function AiPage() {
  return (
    <div className="mx-auto max-w-5xl px-6 py-16">
      <div className="mx-auto max-w-2xl text-center">
        <h1 className="text-3xl font-semibold tracking-tight text-ink-50 sm:text-5xl">
          Keep personal data out of AI, wherever you use it
        </h1>
        <p className="mt-5 text-ink-300 sm:text-lg">
          The AI gets <code className="rounded bg-ink-900 px-1.5 py-0.5 font-mono text-signal-300">[PERSON_1]</code>{" "}
          and you get Dana Levi. One open-source engine, packaged for the places
          your data actually leaks.
        </p>
      </div>

      <div className="mt-14 space-y-5">
        {TOOLS.map(({ icon: Icon, name, who, what, code, href, cta, primary }) => (
          <article key={name} className="rounded-2xl border border-ink-800 bg-ink-900/40 p-6 sm:p-7">
            <div className="flex items-start gap-4">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-signal-400/15 text-signal-400">
                <Icon className="h-5 w-5" strokeWidth={2} />
              </div>
              <div className="min-w-0 flex-1">
                <h2 className="text-lg font-semibold text-ink-50">{name}</h2>
                <p className="text-sm text-ink-400">{who}</p>
                <p className="mt-3 text-sm text-ink-300">{what}</p>
                {code && (
                  <pre className="mt-4 overflow-x-auto rounded-lg border border-ink-800 bg-ink-950 px-4 py-3 font-mono text-xs leading-relaxed text-ink-200">
                    {code}
                  </pre>
                )}
                <a
                  href={href}
                  {...(href.startsWith("http") ? { target: "_blank", rel: "noreferrer" } : {})}
                  onClick={() => trackEvent("ai_tool_link_clicked", { tool: name })}
                  className={`mt-4 inline-flex items-center gap-1.5 text-sm font-medium transition ${
                    primary
                      ? "rounded-lg bg-signal-500 px-4 py-2 text-accent-ink hover:bg-signal-400"
                      : "text-signal-400 hover:text-signal-300"
                  }`}
                >
                  {cta} <ArrowRight className="h-3.5 w-3.5" strokeWidth={2} />
                </a>
              </div>
            </div>
          </article>
        ))}
      </div>

      <section className="mt-16 grid gap-8 rounded-2xl border border-ink-800 p-6 sm:grid-cols-2 sm:p-8">
        <div>
          <h2 className="text-lg font-semibold text-ink-50">Guides for your profession</h2>
          <ul className="mt-3 space-y-2 text-sm">
            {PROFESSIONS.map((p) => (
              <li key={p.slug}>
                <Link to={`/for/${p.slug}`} className="text-ink-300 hover:text-signal-400">
                  {p.plural}: {p.headline[0].toLowerCase() + p.headline.slice(1)}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h2 className="text-lg font-semibold text-ink-50">Rolling this out to a team?</h2>
          <p className="mt-3 text-sm text-ink-300">
            Shared “always hide” lists for client names, central policy, and an
            audit log that records what was hidden but never the values.
          </p>
          <Link
            to="/teams"
            className="mt-4 inline-flex items-center gap-2 rounded-lg bg-signal-500 px-4 py-2 text-sm font-medium text-accent-ink transition hover:bg-signal-400"
          >
            See team plans <ArrowRight className="h-4 w-4" strokeWidth={2} />
          </Link>
        </div>
      </section>
    </div>
  );
}
