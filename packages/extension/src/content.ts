/// <reference types="chrome" />
import { createVault, defaultRedactionOptions, isCategory, type Vault, type VaultConfig, type VaultSnapshot } from "@removemyid/core";
import { addStats, loadSettings, loadVault, saveVault, vaultKey, type Settings } from "./settings";
import { createRestorer } from "./restoreDom";
import { showToast, showSendGuard, showNotice, showFilesCleaned, showFileGuard } from "./ui";
import { accepts, cleanFiles, describeUnchecked } from "./files";

/**
 * Runs on AI chat sites.
 *
 * Outbound: personal data in pasted text is swapped for placeholders before
 * the editor ever sees it, and typed text is checked when the user sends.
 * Inbound: placeholders in the page are shown as the real values again, by
 * editing text nodes in place, never inside an editable element, so what
 * the user sends is always the placeholder version.
 */

const host = location.hostname;
let settings: Settings;
let vault: Vault;
const restorer = createRestorer(() => vault);

/** Synthetic paste events we dispatch ourselves, so we don't handle them twice. */
const ours = new WeakSet<Event>();
/** Set while re-triggering a send the user already approved. */
let bypassGuard = false;

function vaultConfig(): VaultConfig {
  const options = defaultRedactionOptions();
  for (const c of settings.skipCategories) if (isCategory(c)) options[c].enabled = false;
  return { options, alwaysRedact: settings.alwaysRedact, neverRedact: settings.neverRedact };
}

async function init() {
  settings = await loadSettings();
  vault = createVault(vaultConfig(), await loadVault(host));
  if (settings.restoreResponses) restorer.start();

  chrome.storage.onChanged.addListener(async (changes, area) => {
    if (area === "sync" && changes.settings) {
      settings = await loadSettings();
      vault = createVault(vaultConfig(), vault.snapshot());
      if (settings.restoreResponses) restorer.start();
      else restorer.stop();
    }
    // Another tab on this site issued new placeholders: adopt them, so a
    // placeholder means the same thing in every tab.
    if (area === "session" && changes[vaultKey(host)]) {
      const next = changes[vaultKey(host)].newValue as VaultSnapshot | undefined;
      vault = createVault(vaultConfig(), next);
      restorer.refresh();
    }
  });

  document.addEventListener("paste", onPaste, true);
  // Window, capture phase: ahead of every listener the page puts on the
  // document or its React root, so a file is never read before we clean it.
  window.addEventListener("change", onFileInput, true);
  window.addEventListener("input", onFileInput, true);
  window.addEventListener("drop", onDrop, true);
  document.addEventListener("keydown", onKeyDown, true);
  document.addEventListener("click", onClick, true);
}

// ---------------------------------------------------------------- editing --

const EDITABLE = 'textarea, input[type="text"], input:not([type]), [contenteditable=""], [contenteditable="true"], [contenteditable="plaintext-only"]';

function editableFrom(target: EventTarget | null): HTMLElement | null {
  const el = target instanceof Element ? target : null;
  return (el?.closest(EDITABLE) as HTMLElement | null) ?? null;
}

/** Chat composers are multi-line: settings forms and search boxes are not guarded on send. */
const COMPOSER = 'textarea, [contenteditable=""], [contenteditable="true"], [contenteditable="plaintext-only"]';

function composerText(el: HTMLElement): string {
  return el instanceof HTMLTextAreaElement || el instanceof HTMLInputElement ? el.value : el.innerText;
}

/**
 * Put `text` into the editor at the cursor. Rich editors (ProseMirror, Lexical,
 * Quill) build their content from paste events, so a synthetic paste is the
 * one route that keeps their internal state in sync and preserves line breaks.
 * Plain inputs ignore untrusted pastes, so they get a direct insert.
 */
function insertText(el: HTMLElement, text: string) {
  const data = new DataTransfer();
  data.setData("text/plain", text);
  const paste = new ClipboardEvent("paste", { clipboardData: data, bubbles: true, cancelable: true });
  ours.add(paste);
  el.dispatchEvent(paste);
  if (paste.defaultPrevented) return;
  // execCommand acts on wherever the selection is, not on `el`; if `el` isn't
  // live and focused, that could be some other part of the page.
  if (!el.isConnected) return;

  if (el instanceof HTMLTextAreaElement || el instanceof HTMLInputElement) {
    const start = el.selectionStart ?? el.value.length;
    const end = el.selectionEnd ?? start;
    el.setRangeText(text, start, end, "end");
    el.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "insertFromPaste", data: text }));
  } else {
    document.execCommand("insertText", false, text);
  }
}

const nextFrame = () => new Promise<void>((r) => requestAnimationFrame(() => r()));

/**
 * Select everything in the editor in a way the editor itself notices. Rich
 * editors (ProseMirror on ChatGPT and Claude) keep their own selection and
 * sync it from `selectionchange`, which fires asynchronously. Inserting right
 * after a DOM-level select-all therefore went in at the *old* cursor, so
 * "Hide and send" appended the clean text next to the original instead of
 * replacing it. Found on chatgpt.com.
 */
async function selectAll(el: HTMLElement) {
  el.focus();
  if (el instanceof HTMLTextAreaElement || el instanceof HTMLInputElement) {
    el.select();
  } else {
    document.execCommand("selectAll");
    // execCommand("selectAll") can escape a contenteditable on some pages; pin it.
    const sel = getSelection();
    if (sel && (!sel.anchorNode || !el.contains(sel.anchorNode))) {
      const range = document.createRange();
      range.selectNodeContents(el);
      sel.removeAllRanges();
      sel.addRange(range);
    }
  }
  await nextFrame();
  await nextFrame();
}

const squash = (s: string) => s.replace(/\s+/g, " ").trim();

/**
 * Replace the editor's whole content with `text`, then check it really did.
 * Returns false if the editor still holds anything the detectors flag, so the
 * caller can refuse to send rather than send the original.
 */
async function replaceAll(el: HTMLElement, text: string): Promise<boolean> {
  for (let attempt = 0; attempt < 2; attempt++) {
    await selectAll(el);
    if (attempt === 1) {
      document.execCommand("delete");
      await nextFrame();
    }
    insertText(el, text);
    // ChatGPT applies pastes asynchronously; checking two frames later read
    // the box before the new text landed, so a successful replace was
    // treated as failed and retried. Poll for up to a second instead.
    const deadline = performance.now() + 1000;
    while (performance.now() < deadline) {
      await nextFrame();
      if (squash(composerText(el)) === squash(text)) return true;
    }
  }
  return false;
}

/**
 * The connected editor holding `text`. Returns `el` if it is still attached;
 * otherwise the visible composer whose content matches, so we never write
 * into a detached node (whose fallback insert lands at the live cursor).
 */
function liveComposer(el: HTMLElement, text: string): HTMLElement | null {
  if (el.isConnected) return el;
  const want = squash(text);
  const candidates = [...document.querySelectorAll<HTMLElement>(COMPOSER)].filter((c) => c.offsetParent !== null);
  return (
    candidates.find((c) => squash(composerText(c)) === want) ??
    candidates.find((c) => c === document.activeElement || c.contains(document.activeElement)) ??
    null
  );
}

/** True if the editor still contains something the detectors would hide. */
function stillHasPII(el: HTMLElement): boolean {
  const probe = createVault(vaultConfig(), vault.snapshot());
  return probe.pseudonymize(composerText(el)).replaced.length > 0;
}

/**
 * Placeholders already in the conversation that this vault didn't issue
 * (from before a browser restart or extension reload). Reserve their numbers
 * so a new value never reuses one. Found on chatgpt.com: after a reload,
 * Bob's address became [EMAIL_1], which already meant Dana's.
 */
function reservePageTokens(v: Vault) {
  v.reserve(document.body.innerText);
}

function countBy(replaced: { category: string }[]) {
  const counts: Record<string, number> = {};
  for (const r of replaced) counts[r.category] = (counts[r.category] ?? 0) + 1;
  return counts;
}

async function commit(replaced: { category: string }[]) {
  await saveVault(host, vault.snapshot());
  await addStats(countBy(replaced));
}

// ----------------------------------------------------------------- paste --

function onPaste(event: ClipboardEvent) {
  if (!settings?.enabled || ours.has(event)) return;
  const el = editableFrom(event.target);
  if (event.clipboardData && event.clipboardData.files.length > 0) {
    onPasteFiles(event);
    return;
  }
  const text = event.clipboardData?.getData("text/plain");
  if (!el || !text) return;

  reservePageTokens(vault);
  const { text: safe, replaced } = vault.pseudonymize(text);
  if (replaced.length === 0) return;

  event.preventDefault();
  event.stopImmediatePropagation();
  insertText(el, safe);
  void commit(replaced);
  showToast(replaced, () => {
    // "Paste original": the user decided this text is fine to share.
    insertText(el, text);
  });
}

// ----------------------------------------------------------------- files --

/**
 * Files reach a chat three ways: the attach button's <input type=file>,
 * drag and drop, and pasting a file. In each case we stop the event before
 * the page sees it, clean what we can, and hand the page an equivalent event
 * carrying the cleaned files. Files we can't check wait for the user.
 */
async function vetFiles(files: File[], deliver: (files: File[]) => void, cancel: () => void = () => {}) {
  reservePageTokens(vault);
  const result = await cleanFiles(files, vault);
  const replaced = result.cleaned.flatMap((c) => c.replaced);
  if (replaced.length) void commit(replaced);

  if (result.unchecked.length === 0) {
    deliver(result.files);
    if (result.cleaned.length) showFilesCleaned(result.cleaned);
    return;
  }
  showFileGuard(
    result.unchecked.map((u) => ({ name: u.file.name, why: describeUnchecked(u) })),
    result.cleaned.length,
    {
      onUpload: () => deliver(result.files),
      onCancel: cancel,
      onRedactOnSite: () => {
        cancel();
        window.open("https://www.removemyid.com/", "_blank", "noopener");
      },
    }
  );
}

function fileList(files: File[]): FileList {
  const dt = new DataTransfer();
  for (const f of files) dt.items.add(f);
  return dt.files;
}

/** Inputs we are re-firing events on, with the cleaned files already set. */
const releasing = new WeakSet<HTMLInputElement>();

/** Put files into a file input and fire the events a real pick fires. */
function deliverToInput(input: HTMLInputElement, files: File[]) {
  releasing.add(input);
  try {
    input.files = fileList(files);
    input.dispatchEvent(new Event("input", { bubbles: true, composed: true }));
    input.dispatchEvent(new Event("change", { bubbles: true }));
  } finally {
    releasing.delete(input);
  }
}

/**
 * The chat's own attach input, nearest to `from`. Dropped and pasted files
 * are handed over through it: a drop event we construct ourselves carries a
 * DataTransfer whose items have no file-system entry, and sites that read
 * drops with webkitGetAsEntry() (claude.ai does) silently ignore it.
 */
function attachInputNear(from: EventTarget | null, files: File[]): HTMLInputElement | null {
  // ChatGPT has four inputs; the first takes images only. Pick one whose
  // `accept` and `multiple` admit these files, preferring one that takes anything.
  const pick = (inputs: HTMLInputElement[]) => {
    const fits = inputs.filter((i) => !i.disabled && (i.multiple || files.length === 1) && files.every((f) => accepts(i, f)));
    return fits.find((i) => !i.accept.trim()) ?? fits[0] ?? null;
  };
  let node = from instanceof Element ? from : document.activeElement;
  for (let depth = 0; node && depth < 15; depth++, node = node.parentElement) {
    const found = pick([...node.querySelectorAll<HTMLInputElement>('input[type="file"]')]);
    if (found) return found;
  }
  return pick([...document.querySelectorAll<HTMLInputElement>('input[type="file"]')]);
}

function onFileInput(event: Event) {
  const input = event.target;
  if (!(input instanceof HTMLInputElement) || input.type !== "file") return;
  if (!settings?.enabled || releasing.has(input)) return;
  const files = [...(input.files ?? [])];
  if (files.length === 0) return;
  // Browsers fire input then change for one pick. Hold both; handle once.
  event.stopImmediatePropagation();
  if (event.type !== "change") return;
  // Cancelled: leave the input empty, so the page never sees the files.
  void vetFiles(files, (out) => deliverToInput(input, out), () => {
    input.value = "";
  });
}

function onDrop(event: DragEvent) {
  if (!settings?.enabled || ours.has(event)) return;
  const files = [...(event.dataTransfer?.files ?? [])];
  if (files.length === 0) return;
  event.preventDefault();
  event.stopImmediatePropagation();
  const { target, clientX, clientY } = event;
  // The page saw the drag start; tell it the drag is over, or its
  // "drop files here" overlay stays up.
  for (const t of [target, document]) {
    if (!(t instanceof Node)) continue;
    const leave = new DragEvent("dragleave", { bubbles: true, cancelable: true, composed: true, clientX: 0, clientY: 0 });
    ours.add(leave);
    t.dispatchEvent(leave);
  }
  const input = attachInputNear(target, files);
  void vetFiles(files, (out) => {
    if (input?.isConnected) return deliverToInput(input, out);
    const dt = new DataTransfer();
    for (const f of out) dt.items.add(f);
    const again = new DragEvent("drop", { dataTransfer: dt, bubbles: true, cancelable: true, composed: true, clientX, clientY });
    ours.add(again);
    (target instanceof Node && target.isConnected ? target : document.body).dispatchEvent(again);
  });
}

function onPasteFiles(event: ClipboardEvent) {
  const data = event.clipboardData!;
  const files = [...data.files];
  const text = data.getData("text/plain");
  event.preventDefault();
  event.stopImmediatePropagation();
  const target = event.target;
  const el = editableFrom(target);
  const input = attachInputNear(target, files);
  void vetFiles(files, (out) => {
    // Text that came with the files (e.g. a spreadsheet copy) is cleaned
    // too; the HTML version is dropped so the original can't ride along.
    if (text && el) {
      const { text: safe, replaced } = vault.pseudonymize(text);
      if (replaced.length) void commit(replaced);
      insertText(el, safe);
    }
    if (input?.isConnected) return deliverToInput(input, out);
    const dt = new DataTransfer();
    for (const f of out) dt.items.add(f);
    const again = new ClipboardEvent("paste", { clipboardData: dt, bubbles: true, cancelable: true, composed: true });
    ours.add(again);
    (target instanceof Node && target.isConnected ? target : document.activeElement ?? document.body).dispatchEvent(again);
  });
}

// ------------------------------------------------------------------ send --

const SEND_BUTTON = [
  'button[data-testid="send-button"]',
  'button[aria-label="Send message"]',
  'button[aria-label="Send Message"]',
  'button[aria-label*="Send" i]',
  'button[type="submit"]',
].join(", ");

/** The composer that a send button belongs to: the nearest editable in its form/container. */
function composerFor(button: Element): HTMLElement | null {
  let node: Element | null = button;
  const form = button.closest("form");
  const inForm = form?.querySelector(COMPOSER) as HTMLElement | null;
  if (inForm) return inForm;
  for (let i = 0; node && i < 15; i++, node = node.parentElement) {
    const found = node.querySelector(COMPOSER) as HTMLElement | null;
    if (found) return found;
  }
  return null;
}

/**
 * Returns true if the send should be held for the user's decision. Detection
 * runs on a copy of the vault, so a send the user waves through doesn't burn
 * placeholder numbers.
 */
function guardSend(el: HTMLElement, resend: (live?: HTMLElement) => void): boolean {
  if (!settings?.enabled || !settings.scanOnSend || bypassGuard) return false;
  const text = composerText(el);
  if (!text.trim()) return false;

  const probe = createVault(vaultConfig(), vault.snapshot());
  reservePageTokens(probe);
  const { replaced } = probe.pseudonymize(text);
  if (replaced.length === 0) return false;

  showSendGuard(replaced, {
    onReplace: async () => {
      // ChatGPT swaps its editor element once you start typing, so the one we
      // saw at keydown may be detached by now. Act on the live one.
      const live = liveComposer(el, text);
      if (!live) {
        showNotice("Couldn't find the message box, so nothing was sent. Please try again.");
        return;
      }
      reservePageTokens(vault);
      const { text: safe, replaced: done } = vault.pseudonymize(text);
      const ok = await replaceAll(live, safe);
      if (!ok || stillHasPII(live)) {
        // Never send on a failed replace: the original could still be in there.
        showNotice("Couldn't replace the text in this editor, so nothing was sent. Please clear the box and paste your message instead.");
        return;
      }
      void commit(done);
      bypassGuard = true;
      try {
        resend(live);
      } finally {
        bypassGuard = false;
      }
    },
    onSendAnyway: () => {
      bypassGuard = true;
      try {
        resend();
      } finally {
        bypassGuard = false;
      }
    },
  });
  return true;
}

function onKeyDown(event: KeyboardEvent) {
  if (event.key !== "Enter" || event.shiftKey || event.isComposing) return;
  const el = editableFrom(event.target);
  if (!el || el instanceof HTMLInputElement) return;
  const held = guardSend(el, (live) => {
    const current = live ?? (el.isConnected ? el : liveComposer(el, composerText(el)) ?? el);
    const button = findSendButton(current);
    if (button) button.click();
    else current.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", code: "Enter", keyCode: 13, bubbles: true, cancelable: true }));
  });
  if (held) {
    event.preventDefault();
    event.stopImmediatePropagation();
  }
}

const SEND_SELECTORS = [
  'button[data-testid="send-button"]',
  'button[aria-label="Send message"]',
  'button[aria-label="Send Message"]',
  'button[aria-label="Send"]',
  'button[aria-label*="Send" i]',
  'button[type="submit"]',
];

/**
 * The send button for a composer. ChatGPT's sits more than eight levels above
 * the editor, outside the old search radius, so the re-send silently did
 * nothing. Look in the enclosing form first, then widen; within each scope,
 * try selectors in priority order rather than taking the first in DOM order.
 */
function findSendButton(el: HTMLElement): HTMLButtonElement | null {
  const scopes: Element[] = [];
  const form = el.closest("form");
  if (form) scopes.push(form);
  let node: Element | null = el.parentElement;
  for (let i = 0; node && i < 15; i++, node = node.parentElement) scopes.push(node);
  for (const scope of scopes) {
    for (const selector of SEND_SELECTORS) {
      for (const b of scope.querySelectorAll<HTMLButtonElement>(selector)) {
        if (!b.disabled && b.offsetParent !== null) return b;
      }
    }
  }
  return null;
}

function onClick(event: MouseEvent) {
  const button = (event.target as Element | null)?.closest?.(SEND_BUTTON) as HTMLButtonElement | null;
  if (!button) return;
  const el = composerFor(button);
  if (!el) return;
  const held = guardSend(el, () => button.click());
  if (held) {
    event.preventDefault();
    event.stopImmediatePropagation();
  }
}

void init();
