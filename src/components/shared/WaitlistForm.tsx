import { useEffect } from "react";
import { useForm, ValidationError } from "@formspree/react";
import { CheckCircle2 } from "lucide-react";
import { trackEvent } from "../../lib/analytics";

const FORMSPREE_FORM_ID = import.meta.env.VITE_FORMSPREE_FORM_ID;

interface WaitlistFields {
  email: string;
  company: string;
  team_size: string;
  ai_tools: string;
  source: string;
  [key: string]: string;
}

const inputClass =
  "w-full rounded-lg border border-ink-700 bg-ink-950 px-3 py-2.5 text-sm text-ink-100 placeholder:text-ink-500 focus:border-signal-500 focus:outline-none";

/** Teams waitlist. Same Formspree form as feedback, told apart by `source`. */
export default function WaitlistForm({ source }: { source: string }) {
  const [state, handleSubmit] = useForm<WaitlistFields>(FORMSPREE_FORM_ID);

  useEffect(() => {
    if (state.succeeded) trackEvent("teams_waitlist_joined", { source });
  }, [state.succeeded, source]);

  if (state.succeeded) {
    return (
      <div className="flex items-center gap-2 rounded-xl border border-signal-500/30 bg-signal-500/5 px-4 py-4 text-sm text-signal-400">
        <CheckCircle2 className="h-4 w-4 shrink-0" strokeWidth={2} />
        You're on the list. We'll email you when team plans open.
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <input type="hidden" name="source" value={`teams-waitlist:${source}`} />
      <div>
        <label htmlFor="wl-email" className="mb-1 block text-xs font-medium text-ink-300">Work email</label>
        <input id="wl-email" type="email" name="email" required className={inputClass} placeholder="you@company.com" />
        <ValidationError prefix="Email" field="email" errors={state.errors} className="mt-1 text-xs text-red-400" />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor="wl-company" className="mb-1 block text-xs font-medium text-ink-300">Company</label>
          <input id="wl-company" name="company" className={inputClass} />
        </div>
        <div>
          <label htmlFor="wl-size" className="mb-1 block text-xs font-medium text-ink-300">Team size</label>
          <select id="wl-size" name="team_size" className={inputClass} defaultValue="">
            <option value="" disabled>Choose…</option>
            <option>1–10</option>
            <option>11–50</option>
            <option>51–250</option>
            <option>250+</option>
          </select>
        </div>
      </div>
      <div>
        <label htmlFor="wl-tools" className="mb-1 block text-xs font-medium text-ink-300">Which AI tools does your team use?</label>
        <input id="wl-tools" name="ai_tools" className={inputClass} placeholder="ChatGPT, Claude, Copilot, our own app on the OpenAI API…" />
      </div>
      <button
        type="submit"
        disabled={state.submitting}
        className="w-full rounded-lg bg-signal-500 px-4 py-2.5 text-sm font-medium text-accent-ink transition hover:bg-signal-400 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
      >
        {state.submitting ? "Joining…" : "Join the waitlist"}
      </button>
    </form>
  );
}
