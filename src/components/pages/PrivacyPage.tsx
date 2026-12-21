import { Link } from "react-router-dom";
import { usePageMeta } from "../../hooks/usePageMeta";

const UPDATED = "December 21, 2026";

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-10">
      <h2 className="text-xl font-semibold text-ink-50">{title}</h2>
      <div className="mt-3 space-y-3 text-ink-300 [&_li]:ml-5 [&_li]:list-disc [&_li]:pl-1">{children}</div>
    </section>
  );
}

export default function PrivacyPage() {
  usePageMeta(
    "Privacy policy | RemoveMyID",
    "How RemoveMyID's website, browser extension, proxy and command-line tools handle your data: on your device, never on our servers."
  );

  return (
    <div className="mx-auto max-w-3xl px-6 py-16">
      <h1 className="text-3xl font-semibold tracking-tight text-ink-50 sm:text-4xl">Privacy policy</h1>
      <p className="mt-3 text-sm text-ink-400">Last updated {UPDATED}</p>
      <p className="mt-6 text-ink-300">
        RemoveMyID exists to keep personal data from leaving your device. We have no servers that receive your files,
        your chats or the personal details we detect, and we never sell or share data. This policy covers the website at
        removemyid.com, the RemoveMyID browser extension, the self-hosted proxy and Home Assistant add-on, and the
        command-line tool and MCP server.
      </p>

      <Section title="Browser extension">
        <p>
          The extension runs on the AI chat sites listed in its store page (such as chatgpt.com, claude.ai and
          gemini.google.com) and only there. It does all of its work inside your browser.
        </p>
        <ul>
          <li>
            <strong className="text-ink-100">What it reads:</strong> text you paste or type into the chat box, files you
            attach, drop or paste, and the text of the chat page, so it can put real values back where placeholders appear.
          </li>
          <li>
            <strong className="text-ink-100">What it sends to us:</strong> nothing. The extension makes no network requests
            of its own, contains no analytics or tracking, and loads no remote code.
          </li>
          <li>
            <strong className="text-ink-100">What the AI site receives:</strong> your message and files with personal
            details replaced by placeholders such as [EMAIL_1]. If you choose “Send as is” or “Upload anyway”, the site
            receives what you chose to send.
          </li>
          <li>
            <strong className="text-ink-100">The placeholder map</strong> (which placeholder stands for which real value)
            is kept in your browser's session storage: in memory, never written to disk by the extension, never synced,
            and erased when you close the browser, reload the extension or press “Forget”.
          </li>
          <li>
            <strong className="text-ink-100">Settings</strong>, including your “Always hide” and “Never hide” lists, are
            stored with Chrome's sync storage. If you have Chrome sync turned on, Google syncs them between your own
            browsers as part of your Google account. Don't put anything in those lists you wouldn't want synced.
          </li>
          <li>
            <strong className="text-ink-100">Statistics</strong> shown in the popup are counts per category (for example
            “12 email addresses”), stored only on this device. They never contain the values.
          </li>
        </ul>
        <p>
          The extension's use of information is limited to providing its single purpose: removing personal details
          from what you send to AI chat sites and showing them back to you. It complies with the Chrome Web Store User
          Data Policy, including the Limited Use requirements.
        </p>
      </Section>

      <Section title="Website">
        <ul>
          <li>
            Files you redact on removemyid.com are processed in your browser tab. They are never uploaded to us or anyone
            else.
          </li>
          <li>
            We use Google Analytics to count page views and product events such as “redaction completed” or the file type
            chosen. Events never include file contents, file names or detected personal details. Google Analytics sets
            cookies and processes your IP address under Google's own privacy policy.
          </li>
          <li>
            If you send feedback or join the Teams waitlist, the form is delivered through Formspree and we receive what
            you typed, including your email address. We use it only to reply or to contact you about RemoveMyID, and
            delete it on request.
          </li>
        </ul>
      </Section>

      <Section title="Proxy, Home Assistant add-on, CLI and MCP server">
        <p>
          These run on your own computer or server. They talk only to the AI provider you configure, sending requests
          with personal details replaced, and send nothing to us. The proxy keeps placeholder maps in memory for the
          duration of a single request.
        </p>
      </Section>

      <Section title="Children">
        <p>RemoveMyID is not directed at children under 13, and we do not knowingly collect their data.</p>
      </Section>

      <Section title="Changes and contact">
        <p>
          If this policy changes, we'll update the date above. The code is open source, so you can check every claim
          here yourself on{" "}
          <a className="underline hover:text-ink-50" href="https://github.com/Sinaini/removemyid">GitHub</a>. Questions:
          open an issue there or use the feedback form on the <Link className="underline hover:text-ink-50" to="/">home page</Link>.
        </p>
      </Section>
    </div>
  );
}
