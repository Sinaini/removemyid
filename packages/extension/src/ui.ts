import { CATEGORY_DEFS, isCategory } from "@removemyid/core";

/**
 * In-page UI, rendered in a closed shadow root so the host page's CSS can't
 * restyle it and its scripts can't read it. The host element carries
 * data-removemyid-ui so the restorer never rewrites our own text.
 */

const STYLE = `
:host { all: initial; }
.wrap { position: fixed; z-index: 2147483647; right: 20px; bottom: 96px; max-width: 360px;
  font: 13px/1.45 system-ui, -apple-system, "Segoe UI", sans-serif; color: #0f172a; }
.card { background: #fff; border: 1px solid #e2e8f0; border-radius: 10px; padding: 12px 14px;
  box-shadow: 0 10px 30px rgba(15,23,42,.18); }
.title { font-weight: 600; margin: 0 0 4px; display: flex; gap: 8px; align-items: center; }
.dot { width: 8px; height: 8px; border-radius: 50%; background: #16a34a; flex: none; }
.dot.warn { background: #d97706; }
.list { margin: 6px 0 10px; padding: 0; list-style: none; color: #475569; max-height: 140px; overflow: auto; }
.list li { display: flex; justify-content: space-between; gap: 12px; padding: 1px 0; }
.list code { font: 12px ui-monospace, SFMono-Regular, Menlo, monospace; color: #0f172a; }
.list.files li { display: block; }
.list.files strong { color: inherit; font-weight: 600; margin-right: 6px; }
.row { display: flex; gap: 8px; justify-content: flex-end; }
button { font: inherit; border-radius: 7px; padding: 6px 10px; cursor: pointer; border: 1px solid #cbd5e1;
  background: #fff; color: #0f172a; }
button.primary { background: #0f172a; border-color: #0f172a; color: #fff; }
button:focus-visible { outline: 2px solid #2563eb; outline-offset: 2px; }
.muted { color: #64748b; }
@media (prefers-color-scheme: dark) {
  .card { background: #0f172a; border-color: #334155; color: #e2e8f0; }
  .list { color: #94a3b8; } .list code { color: #e2e8f0; }
  button { background: #1e293b; border-color: #334155; color: #e2e8f0; }
  button.primary { background: #e2e8f0; border-color: #e2e8f0; color: #0f172a; }
}`;

let current: HTMLElement | null = null;

function mount(): ShadowRoot {
  current?.remove();
  const host = document.createElement("div");
  host.setAttribute("data-removemyid-ui", "");
  document.documentElement.appendChild(host);
  current = host;
  const root = host.attachShadow({ mode: "closed" });
  const style = document.createElement("style");
  style.textContent = STYLE;
  root.appendChild(style);
  return root;
}

function dismiss() {
  current?.remove();
  current = null;
}

function label(category: string, count = 1): string {
  if (!isCategory(category)) return category;
  const def = CATEGORY_DEFS[category];
  return (count === 1 ? def.singular : def.plural).toLowerCase();
}

function summarise(replaced: { category: string }[]): string {
  const counts = new Map<string, number>();
  for (const r of replaced) counts.set(r.category, (counts.get(r.category) ?? 0) + 1);
  return [...counts].map(([c, n]) => `${n} ${label(c, n)}`).join(", ");
}

function el<K extends keyof HTMLElementTagNameMap>(tag: K, props: Partial<HTMLElementTagNameMap[K]> = {}, ...children: (Node | string)[]) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}

type Replaced = { category: string; token: string; original: string };

const clip = (s: string) => (s.length > 28 ? s.slice(0, 27) + "…" : s);

function list(replaced: Replaced[]) {
  const seen = new Set<string>();
  const ul = el("ul", { className: "list" });
  for (const r of replaced) {
    if (seen.has(r.token)) continue;
    seen.add(r.token);
    ul.append(el("li", { title: label(r.category) }, el("span", {}, clip(r.original)), el("code", {}, r.token)));
  }
  return ul;
}

/** After a paste was rewritten. Disappears on its own. */
export function showToast(replaced: Replaced[], onPasteOriginal: () => void) {
  const root = mount();
  const original = el("button", { textContent: "Paste original instead" });
  const ok = el("button", { className: "primary", textContent: "OK" });
  root.append(
    el(
      "div",
      { className: "wrap" },
      el(
        "div",
        { className: "card", role: "status" },
        el("p", { className: "title" }, el("span", { className: "dot" }), `Hid ${summarise(replaced)}`),
        el("p", { className: "muted" }, "The AI sees placeholders. You'll see the real values in its answer."),
        list(replaced),
        el("div", { className: "row" }, original, ok)
      )
    )
  );
  original.onclick = () => {
    dismiss();
    onPasteOriginal();
  };
  ok.onclick = dismiss;
  const timer = setTimeout(dismiss, 8000);
  root.addEventListener("pointerenter", () => clearTimeout(timer), true);
}

/** Before a typed message containing personal data is sent. */
export function showSendGuard(
  replaced: Replaced[],
  actions: { onReplace: () => void; onSendAnyway: () => void }
) {
  const root = mount();
  const replace = el("button", { className: "primary", textContent: "Hide and send" });
  const anyway = el("button", { textContent: "Send as is" });
  const cancel = el("button", { textContent: "Edit" });
  root.append(
    el(
      "div",
      { className: "wrap" },
      el(
        "div",
        { className: "card", role: "alertdialog", ariaLabel: "Personal data in your message" },
        el("p", { className: "title" }, el("span", { className: "dot warn" }), `Your message contains ${summarise(replaced)}`),
        list(replaced),
        el("div", { className: "row" }, cancel, anyway, replace)
      )
    )
  );
  replace.onclick = () => {
    dismiss();
    actions.onReplace();
  };
  anyway.onclick = () => {
    dismiss();
    actions.onSendAnyway();
  };
  cancel.onclick = dismiss;
  replace.focus();
}

/** A short message with no actions, e.g. when a replace could not be verified. */
export function showNotice(message: string) {
  const root = mount();
  const ok = el("button", { className: "primary", textContent: "OK" });
  root.append(
    el(
      "div",
      { className: "wrap" },
      el(
        "div",
        { className: "card", role: "alert" },
        el("p", { className: "title" }, el("span", { className: "dot warn" }), "Not sent"),
        el("p", { className: "muted" }, message),
        el("div", { className: "row" }, ok)
      )
    )
  );
  ok.onclick = dismiss;
  ok.focus();
}

/** After text files were cleaned on their way in. Disappears on its own. */
export function showFilesCleaned(cleaned: { name: string; replaced: Replaced[] }[]) {
  const root = mount();
  const ok = el("button", { className: "primary", textContent: "OK" });
  const all = cleaned.flatMap((c) => c.replaced);
  const names = cleaned.map((c) => c.name).join(", ");
  root.append(
    el(
      "div",
      { className: "wrap" },
      el(
        "div",
        { className: "card", role: "status" },
        el("p", { className: "title" }, el("span", { className: "dot" }), `Cleaned ${clip(names)}: hid ${summarise(all)}`),
        el("p", { className: "muted" }, "The AI gets a copy with placeholders. You'll see the real values in its answer."),
        list(all),
        el("div", { className: "row" }, ok)
      )
    )
  );
  ok.onclick = dismiss;
  const timer = setTimeout(dismiss, 8000);
  root.addEventListener("pointerenter", () => clearTimeout(timer), true);
}

/** Before uploading files we couldn't check. Nothing is uploaded until the user picks. */
export function showFileGuard(
  unchecked: { name: string; why: string }[],
  cleanedCount: number,
  actions: { onUpload: () => void; onCancel: () => void; onRedactOnSite: () => void }
) {
  const root = mount();
  const upload = el("button", { textContent: "Upload anyway" });
  const site = el("button", { className: "primary", textContent: "Redact it first" });
  const cancel = el("button", { textContent: "Cancel" });
  const ul = el("ul", { className: "list files" });
  for (const u of unchecked) ul.append(el("li", {}, el("strong", {}, clip(u.name)), el("span", {}, u.why)));
  root.append(
    el(
      "div",
      { className: "wrap" },
      el(
        "div",
        { className: "card", role: "alertdialog", ariaLabel: "Files RemoveMyID can't check" },
        el(
          "p",
          { className: "title" },
          el("span", { className: "dot warn" }),
          unchecked.length === 1 ? "This file wasn't checked for personal data" : `${unchecked.length} files weren't checked for personal data`
        ),
        ul,
        el(
          "p",
          { className: "muted" },
          (cleanedCount ? `Text files in this upload were cleaned. ` : "") +
            "If it holds names, IDs or contact details, the AI will see them. “Redact it first” opens removemyid.com, which cleans files without uploading them."
        ),
        el("div", { className: "row" }, cancel, upload, site)
      )
    )
  );
  // Closing the card any way other than "Upload anyway" uploads nothing.
  upload.onclick = () => {
    dismiss();
    actions.onUpload();
  };
  site.onclick = () => {
    dismiss();
    actions.onRedactOnSite();
  };
  cancel.onclick = () => {
    dismiss();
    actions.onCancel();
  };
  site.focus();
}
