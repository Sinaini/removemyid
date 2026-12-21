import { useMemo, useState } from "react";
import { createVault } from "@removemyid/core";
import { ArrowDown, Eye, Bot, User } from "lucide-react";

const SAMPLE =
  "Draft a polite reminder to Dana Levi (dana.levi@gmail.com, 054-399-0303) that invoice 4471 for the Herzl St. renovation is 30 days overdue.";

/**
 * The whole pitch in one widget: what you type, what the AI receives, and what
 * you read back. Runs the real engine in the visitor's browser, so it doubles
 * as proof that nothing is uploaded.
 */
export default function AiDemo() {
  const [prompt, setPrompt] = useState(SAMPLE);

  const { seen, reply, restored, count } = useMemo(() => {
    const vault = createVault();
    const { text, replaced } = vault.pseudonymize(prompt);
    const person = replaced.find((r) => r.category === "person")?.token;
    const email = replaced.find((r) => r.category === "email")?.token;
    const reply = person
      ? `Hi ${person}, a friendly reminder that the invoice is now 30 days overdue.${email ? ` I'll send a copy to ${email} as well.` : ""}`
      : "Here's a polite reminder you can send.";
    return { seen: text, reply, restored: vault.restore(reply), count: replaced.length };
  }, [prompt]);

  const highlight = (text: string) =>
    text.split(/(\[[A-Z]+_\d+\])/g).map((part, i) =>
      /^\[[A-Z]+_\d+\]$/.test(part) ? (
        <mark key={i} className="rounded bg-signal-500/15 px-1 font-mono text-[0.85em] text-signal-300">
          {part}
        </mark>
      ) : (
        <span key={i}>{part}</span>
      )
    );

  return (
    <div className="mx-auto mt-12 max-w-3xl text-left">
      <div className="rounded-2xl border border-ink-800 bg-ink-900/60 p-4 sm:p-5">
        <label htmlFor="ai-demo" className="flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-ink-400">
          <User className="h-3.5 w-3.5" strokeWidth={2} /> You type (try editing it)
        </label>
        <textarea
          id="ai-demo"
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          rows={3}
          className="mt-2 w-full resize-none rounded-lg border border-ink-700 bg-ink-950 px-3 py-2.5 text-sm text-ink-100 focus:border-signal-500 focus:outline-none"
        />

        <div className="my-3 flex items-center gap-2 text-xs text-ink-400">
          <ArrowDown className="h-3.5 w-3.5 text-signal-400" strokeWidth={2} />
          {count} personal detail{count === 1 ? "" : "s"} hidden on your device
        </div>

        <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-ink-400">
          <Bot className="h-3.5 w-3.5" strokeWidth={2} /> The AI sees
        </div>
        <p className="mt-2 rounded-lg border border-ink-800 bg-ink-950/60 px-3 py-2.5 text-sm text-ink-200">{highlight(seen)}</p>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div>
            <div className="text-xs font-medium uppercase tracking-wide text-ink-400">The AI answers</div>
            <p className="mt-2 rounded-lg border border-ink-800 bg-ink-950/60 px-3 py-2.5 text-sm text-ink-300">{highlight(reply)}</p>
          </div>
          <div>
            <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-ink-400">
              <Eye className="h-3.5 w-3.5" strokeWidth={2} /> You read
            </div>
            <p className="mt-2 rounded-lg border border-signal-500/30 bg-signal-500/5 px-3 py-2.5 text-sm text-ink-100">{restored}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
