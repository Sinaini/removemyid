import type { Vault } from "@removemyid/core";

/**
 * Request and response rewriting for LLM APIs, independent of any HTTP code so
 * it can be tested on plain objects.
 *
 * Request side: every chat API nests user-visible text under a small set of
 * keys (`content`, `text`, `system`, `prompt`, `input`, `instructions`, and
 * `arguments` for tool calls echoed back in history). We walk the body and
 * pseudonymise string values under those keys only, so `model`, `role`, ids
 * and parameters are never touched. Messages are visited in order, so a fresh
 * vault per request yields the same tokens for the same history: no
 * server-side state, and still `[PERSON_1]` on every turn.
 *
 * Response side: restoring is safe on any string, because the vault only
 * replaces tokens it issued. So non-streamed responses are restored wholesale.
 */

const TEXT_KEYS = new Set([
  "content",
  "text",
  "system",
  "prompt",
  "input",
  "instructions",
  "arguments",
  "partial_json",
]);

/** Keys whose subtree is never text for the model: binary payloads and URLs. */
const SKIP_KEYS = new Set(["image_url", "source", "inline_data", "inlineData", "file_data", "fileData", "data"]);

export interface RequestStats {
  replaced: number;
  byCategory: Record<string, number>;
}

export function pseudonymizeRequest(body: unknown, vault: Vault): { body: unknown; stats: RequestStats } {
  const stats: RequestStats = { replaced: 0, byCategory: {} };

  // `isText` is decided by the *nearest* key only: a string is pseudonymised
  // when its own key (or the key of the string array holding it) is a text
  // key. Objects reset it, so `{ role: "user" }` inside `input: [...]` or
  // `{ type: "text" }` inside `content: [...]` stay untouched, while the
  // `text`/`content` keys at each nesting level are still found.
  const visit = (value: unknown, isText: boolean): unknown => {
    if (typeof value === "string") {
      if (!isText) return value;
      const { text, replaced } = vault.pseudonymize(value);
      for (const r of replaced) {
        stats.replaced += 1;
        stats.byCategory[r.category] = (stats.byCategory[r.category] ?? 0) + 1;
      }
      return text;
    }
    if (Array.isArray(value)) return value.map((v) => visit(v, isText));
    if (value && typeof value === "object") {
      const out: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(value)) {
        out[k] = SKIP_KEYS.has(k) ? v : visit(v, TEXT_KEYS.has(k));
      }
      return out;
    }
    return value;
  };

  return { body: visit(body, false), stats };
}

export function restoreDeep(value: unknown, vault: Vault): unknown {
  if (typeof value === "string") return vault.restore(value);
  if (Array.isArray(value)) return value.map((v) => restoreDeep(v, vault));
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) out[k] = restoreDeep(v, vault);
    return out;
  }
  return value;
}
