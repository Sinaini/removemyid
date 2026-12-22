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
/** Content part types that carry a file rather than text. */
const FILE_PART_TYPES = new Set([
  "image_url", "input_image", "image", "document", "file", "input_file", "input_audio", "audio", "container_upload",
]);
/** Gemini marks files by key instead of by type. */
const FILE_PART_KEYS = ["inline_data", "inlineData", "file_data", "fileData"];

const SKIP_KEYS = new Set(["image_url", "source", "inline_data", "inlineData", "file_data", "fileData", "data"]);

export interface RequestStats {
  replaced: number;
  byCategory: Record<string, number>;
  /** Files in the request (images, audio, documents). These are not rewritten. */
  attachments: number;
}

type Json = Record<string, unknown>;
const isObject = (v: unknown): v is Json => !!v && typeof v === "object" && !Array.isArray(v);

/** Tool calls and results kept in history as objects, where any string may be personal. */
function isToolPayload(parent: Json, key: string): boolean {
  return (
    (key === "input" && parent.type === "tool_use") ||
    (key === "output" && typeof parent.type === "string" && parent.type.endsWith("_call_output")) ||
    ((key === "args" || key === "response") && typeof parent.name === "string")
  );
}

export function pseudonymizeRequest(body: unknown, vault: Vault): { body: unknown; stats: RequestStats } {
  const stats: RequestStats = { replaced: 0, byCategory: {}, attachments: 0 };

  // `isText` is decided by the *nearest* key only: a string is pseudonymised
  // when its own key (or the key of the string array holding it) is a text
  // key. Objects reset it, so `{ role: "user" }` inside `input: [...]` or
  // `{ type: "text" }` inside `content: [...]` stay untouched, while the
  // `text`/`content` keys at each nesting level are still found.
  // `deep` marks a tool payload: there every nested string counts as text,
  // except in content parts, which have their own `type`.
  const visit = (value: unknown, isText: boolean, deep = false): unknown => {
    if (typeof value === "string") {
      if (!isText) return value;
      // JSON inside a string can spell a Hebrew name as \\u05e0..., which no
      // search would find. Decode it first.
      if (/^\s*[[{]/.test(value) && /\\u[0-9a-f]{4}/i.test(value)) {
        try {
          return JSON.stringify(visit(JSON.parse(value), true, true));
        } catch {
          // Not JSON after all: treat it as plain text.
        }
      }
      const { text, replaced } = vault.pseudonymize(value);
      for (const r of replaced) {
        stats.replaced += 1;
        stats.byCategory[r.category] = (stats.byCategory[r.category] ?? 0) + 1;
      }
      return text;
    }
    if (Array.isArray(value)) return value.map((v) => visit(v, isText, deep));
    if (isObject(value)) {
      const source = value.source;
      // Anthropic documents can carry their text inline.
      const textSource = isObject(source) && (source.type === "text" || source.type === "content");
      const isFile =
        (typeof value.type === "string" && FILE_PART_TYPES.has(value.type)) || FILE_PART_KEYS.some((k) => isObject(value[k]));
      if (isFile && !textSource) stats.attachments += 1;

      const out: Json = {};
      for (const [k, v] of Object.entries(value)) {
        if (k === "source" && textSource) {
          const inline = source as Json;
          out[k] = inline.type === "text" ? { ...inline, data: visit(inline.data, true) } : visit(inline, false);
        } else if (deep && !isFile) {
          out[k] = visit(v, k !== "type", true);
        } else if (SKIP_KEYS.has(k)) {
          out[k] = v;
        } else {
          const payload = isToolPayload(value, k);
          out[k] = visit(v, payload || TEXT_KEYS.has(k), payload);
        }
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
