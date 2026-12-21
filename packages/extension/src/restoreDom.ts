import type { Vault } from "@removemyid/core";

/**
 * Shows real values in place of placeholders in the page.
 *
 * Constraints, each learned the hard way by extensions like this one:
 *
 * - **Never inside an editable element.** If the composer showed "Dana Levi"
 *   instead of `[PERSON_1]`, the next send would leak it.
 * - **No new DOM nodes.** Chat UIs are React/Svelte apps that keep references
 *   to their text nodes while streaming. Wrapping text in a <span> orphans
 *   those references and the stream renders garbage. So we only rewrite
 *   `nodeValue` in place, and mark restored text with the CSS Custom
 *   Highlight API, which styles ranges without touching the tree.
 * - **Reverted if it becomes editable.** Some UIs make rendered content
 *   editable later (ChatGPT's email-draft card is a ProseMirror editor that
 *   turns editable after it renders). Restored text inside it would let an
 *   edit absorb the real value into the app's state, so every restored node is
 *   tracked and switched back to placeholders the moment it is inside an
 *   editable element.
 * - **Idempotent.** The framework will overwrite our edit on its next render
 *   (during streaming, many times a second); the observer simply restores
 *   again. Restored text contains no placeholders, so a second pass is a no-op.
 */

const TOKEN_HINT = /[A-Za-z]+_\d+/;
const EDITABLE = 'textarea, input, [contenteditable=""], [contenteditable="true"], [contenteditable="plaintext-only"]';
const SKIP_TAGS = new Set(["SCRIPT", "STYLE", "NOSCRIPT", "TEXTAREA", "INPUT"]);
const HIGHLIGHT = "removemyid-restored";

export function createRestorer(getVault: () => Vault) {
  let observer: MutationObserver | null = null;
  const pending = new Set<Node>();
  let scheduled = false;
  const ranges = new Set<Range>();
  /** Every node we rewrote: what it said before, and what we made it say. */
  const restored = new Map<Text, { tokens: string; real: string }>();

  const highlightSupported = typeof CSS !== "undefined" && "highlights" in CSS;

  const skip = (node: Node): boolean => {
    const el = node.nodeType === Node.ELEMENT_NODE ? (node as Element) : node.parentElement;
    if (!el) return true;
    if (SKIP_TAGS.has(el.tagName)) return true;
    if (el.closest(EDITABLE)) return true;
    if (el.closest("[data-removemyid-ui]")) return true;
    return false;
  };

  const restoreTextNode = (node: Text) => {
    const before = node.nodeValue ?? "";
    if (!TOKEN_HINT.test(before) || skip(node)) return;
    const vault = getVault();
    const after = vault.restore(before);
    if (after === before) return;
    node.nodeValue = after;
    restored.set(node, { tokens: before, real: after });

    if (highlightSupported) {
      // Mark each restored value. Positions are found by locating originals
      // in the new text, which is enough for a visual cue.
      for (const entry of vault.entries()) {
        let from = 0;
        let at: number;
        while ((at = after.indexOf(entry.original, from)) !== -1) {
          const range = document.createRange();
          range.setStart(node, at);
          range.setEnd(node, at + entry.original.length);
          ranges.add(range);
          from = at + entry.original.length;
        }
      }
    }
  };

  const walk = (root: Node) => {
    if (root.nodeType === Node.TEXT_NODE) return restoreTextNode(root as Text);
    if (root.nodeType !== Node.ELEMENT_NODE && root.nodeType !== Node.DOCUMENT_NODE) return;
    if (root.nodeType === Node.ELEMENT_NODE && skip(root)) return;
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    let n: Node | null;
    while ((n = walker.nextNode())) restoreTextNode(n as Text);
  };

  const flush = () => {
    scheduled = false;
    const nodes = [...pending];
    pending.clear();
    // Undo restores that are now inside an editable, before anything else.
    for (const [node, rec] of restored) {
      if (!node.isConnected || node.nodeValue !== rec.real) restored.delete(node);
      else if (skip(node)) {
        node.nodeValue = rec.tokens;
        restored.delete(node);
      }
    }
    if (getVault().size() === 0) return;
    for (const node of nodes) if (node.isConnected) walk(node);
    if (highlightSupported) {
      for (const r of ranges) if (r.collapsed || !r.startContainer.isConnected) ranges.delete(r);
      (CSS as any).highlights.set(HIGHLIGHT, new (window as any).Highlight(...ranges));
    }
  };

  const schedule = (node: Node) => {
    pending.add(node);
    if (!scheduled) {
      scheduled = true;
      requestAnimationFrame(flush);
    }
  };

  return {
    start() {
      if (observer) return;
      observer = new MutationObserver((mutations) => {
        for (const m of mutations) {
          if (m.type === "characterData") schedule(m.target);
          else if (m.type === "attributes") schedule(m.target);
          else for (const n of m.addedNodes) schedule(n);
        }
      });
      observer.observe(document.body, {
        childList: true,
        subtree: true,
        characterData: true,
        attributes: true,
        attributeFilter: ["contenteditable"],
      });
      schedule(document.body);
    },
    stop() {
      observer?.disconnect();
      observer = null;
      if (highlightSupported) (CSS as any).highlights.delete(HIGHLIGHT);
      ranges.clear();
      for (const [node, rec] of restored) if (node.isConnected && node.nodeValue === rec.real) node.nodeValue = rec.tokens;
      restored.clear();
    },
    /** New placeholders are known: sweep the page again. */
    refresh() {
      if (observer) schedule(document.body);
    },
  };
}
