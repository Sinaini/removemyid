import { Check } from "lucide-react";
import { usePageMeta } from "../../hooks/usePageMeta";
import WaitlistForm from "../shared/WaitlistForm";

const FREE = [
  "Browser extension for every major AI chat",
  "File, PDF and image redaction",
  "Self-hosted proxy, MCP server and CLI",
  "Personal “always hide” and “never hide” lists",
];

const TEAM = [
  "Shared lists: client names, codenames and addresses, managed centrally",
  "Policy pushed to every browser (block, warn or auto-hide per category)",
  "Audit log of what kind of data was hidden, and where. Never the values",
  "Proxy dashboard with per-app usage and SSO",
  "Deploy via Chrome/Edge enterprise policy",
];

export default function TeamsPage() {
  usePageMeta(
    "RemoveMyID for teams: stop personal data leaking into AI",
    "Shared redaction rules, central policy and an audit log for teams using ChatGPT, Claude and Copilot. Join the waitlist."
  );

  return (
    <div className="mx-auto max-w-5xl px-6 py-16">
      <div className="mx-auto max-w-2xl text-center">
        <h1 className="text-3xl font-semibold tracking-tight text-ink-50 sm:text-5xl">
          Your team already pastes customer data into AI
        </h1>
        <p className="mt-5 text-ink-300 sm:text-lg">
          Banning it doesn't work, and enterprise data-loss tools cost more than
          your AI budget. RemoveMyID lets people keep using the AI tools they
          like, with the personal data taken out first.
        </p>
      </div>

      <div className="mt-14 grid gap-6 md:grid-cols-2">
        <div className="rounded-2xl border border-ink-800 bg-ink-900/40 p-7">
          <h2 className="text-lg font-semibold text-ink-50">Individual</h2>
          <p className="mt-1 text-3xl font-semibold text-ink-50">Free</p>
          <p className="text-sm text-ink-400">Open source, forever.</p>
          <ul className="mt-6 space-y-3 text-sm text-ink-300">
            {FREE.map((f) => (
              <li key={f} className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-signal-400" strokeWidth={2} />{f}</li>
            ))}
          </ul>
        </div>
        <div className="rounded-2xl border border-signal-500/40 bg-signal-500/5 p-7">
          <h2 className="text-lg font-semibold text-ink-50">Team</h2>
          <p className="mt-1 text-3xl font-semibold text-ink-50">Early access</p>
          <p className="text-sm text-ink-400">Per-seat pricing. Waitlist members get founding-customer pricing.</p>
          <ul className="mt-6 space-y-3 text-sm text-ink-300">
            <li className="text-ink-400">Everything in Individual, plus:</li>
            {TEAM.map((f) => (
              <li key={f} className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-signal-400" strokeWidth={2} />{f}</li>
            ))}
          </ul>
        </div>
      </div>

      <div className="mx-auto mt-14 max-w-lg">
        <h2 className="text-center text-xl font-semibold text-ink-50">Join the waitlist</h2>
        <p className="mt-2 text-center text-sm text-ink-400">
          We're onboarding a small number of teams first and will email you when it's ready.
        </p>
        <div className="mt-6">
          <WaitlistForm source="teams-page" />
        </div>
      </div>
    </div>
  );
}
