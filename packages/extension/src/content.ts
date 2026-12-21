/// <reference types="chrome" />
import { createVault, defaultRedactionOptions, isCategory, type Vault, type VaultConfig, type VaultSnapshot } from "@removemyid/core";
import { addStats, loadSettings, loadVault, saveVault, vaultKey, type Settings } from "./settings";
import { createRestorer } from "./restoreDom";
import { showToast, showSendGuard } from "./ui";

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

  if (el instanceof HTMLTextAreaElement || el instanceof HTMLInputElement) {
    const start = el.selectionStart ?? el.value.length;
    const end = el.selectionEnd ?? start;
    el.setRangeText(text, start, end, "end");
    el.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "insertFromPaste", data: text }));
  } else {
    document.execCommand("insertText", false, text);
  }
}

function selectAll(el: HTMLElement) {
  el.focus();
  if (el instanceof HTMLTextAreaElement || el instanceof HTMLInputElement) el.select();
  else {
    const range = document.createRange();
    range.selectNodeContents(el);
    const sel = getSelection();
    sel?.removeAllRanges();
    sel?.addRange(range);
  }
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
  const text = event.clipboardData?.getData("text/plain");
  if (!el || !text) return;
  // Files (images, PDFs) pass through untouched; we only rewrite text.
  if (event.clipboardData && event.clipboardData.files.length > 0) return;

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
  for (let i = 0; node && i < 8; i++, node = node.parentElement) {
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
function guardSend(el: HTMLElement, resend: () => void): boolean {
  if (!settings?.enabled || !settings.scanOnSend || bypassGuard) return false;
  const text = composerText(el);
  if (!text.trim()) return false;

  const probe = createVault(vaultConfig(), vault.snapshot());
  const { replaced } = probe.pseudonymize(text);
  if (replaced.length === 0) return false;

  showSendGuard(replaced, {
    onReplace: () => {
      const { text: safe, replaced: done } = vault.pseudonymize(text);
      selectAll(el);
      insertText(el, safe);
      void commit(done);
      // Let the editor process the new content before sending.
      setTimeout(() => {
        bypassGuard = true;
        try {
          resend();
        } finally {
          bypassGuard = false;
        }
      }, 50);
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
  const held = guardSend(el, () => {
    const button = findSendButton(el);
    if (button) button.click();
    else el.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", code: "Enter", keyCode: 13, bubbles: true, cancelable: true }));
  });
  if (held) {
    event.preventDefault();
    event.stopImmediatePropagation();
  }
}

function findSendButton(el: HTMLElement): HTMLButtonElement | null {
  let node: Element | null = el;
  for (let i = 0; node && i < 8; i++, node = node.parentElement) {
    const button = node.querySelector(SEND_BUTTON) as HTMLButtonElement | null;
    if (button) return button;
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
