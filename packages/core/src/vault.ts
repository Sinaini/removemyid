import type { PIICategory, PIIMatch, RedactionOptions } from "./types";
import { CATEGORY_DEFS } from "./registry";
import { findAllMatches } from "./redact";
import { findLiteralMatches } from "./literal";
import { resolveOverlaps } from "./overlap";

/**
 * A reversible pseudonymisation session.
 *
 * The file-redaction app throws the mapping away: `[PERSON_1]` in a downloaded
 * file is meant to stay `[PERSON_1]`. The AI use cases need the opposite. A
 * prompt goes out with `Dana Levi` replaced by `[PERSON_1]`, the model answers
 * in terms of `[PERSON_1]`, and the answer has to come back with the real name.
 *
 * A vault therefore has to be:
 *
 * - **Conversation-scoped.** `[PERSON_1]` must mean the same person in message
 *   1 and message 12, or the model's context stops making sense. One vault per
 *   conversation, reused for every turn.
 * - **Serialisable.** The browser extension keeps it in session storage across
 *   tab reloads, and the proxy may keep one per conversation id.
 * - **Tolerant on the way back.** Models rewrite tokens: they drop brackets
 *   (`PERSON_1`), change case (`Person_1`) and split them across stream chunks.
 *   `restore` and `createStreamRestorer` handle all three, but only ever replace
 *   tokens this vault actually issued, so text that merely looks like a token
 *   stays as it is.
 */

export interface VaultEntry {
  token: string;
  category: PIICategory;
  original: string;
}

export interface VaultSnapshot {
  version: 1;
  entries: VaultEntry[];
}

export interface VaultConfig {
  /** Which categories to detect. Defaults to each category's default. */
  options?: RedactionOptions;
  /**
   * Terms that are always pseudonymised whatever the detectors think, such as
   * client names, project codenames or a home address. They become `[TERM_n]`.
   */
  alwaysRedact?: readonly string[];
  /**
   * Terms that are never pseudonymised, even when a detector flags them: your
   * own company name, a public product name, "Home Assistant".
   */
  neverRedact?: readonly string[];
}

export interface PseudonymizeResult {
  text: string;
  /** The matches that were replaced in this call, in document order. */
  replaced: Array<VaultEntry & { start: number; end: number }>;
}

export interface StreamRestorer {
  /** Feed a chunk; returns the text that is now safe to emit. */
  push(chunk: string): string;
  /** End of stream: returns whatever was still being held back. */
  flush(): string;
}

export interface Vault {
  pseudonymize(text: string): PseudonymizeResult;
  /**
   * Never issue a token that already appears in `text` but isn't ours. When
   * a vault starts empty mid-conversation (the browser restarted, or the
   * extension reloaded), `[EMAIL_1]` may already be in the chat meaning
   * someone else; issuing it again would make the model, and the restored
   * page, conflate two people. Call with the visible conversation first.
   */
  reserve(text: string): void;
  restore(text: string): string;
  createStreamRestorer(): StreamRestorer;
  entries(): VaultEntry[];
  snapshot(): VaultSnapshot;
  size(): number;
  clear(): void;
}

/** User-supplied terms get their own prefix rather than the manual category's. */
const TERM_PREFIX = "TERM";

function prefixFor(category: PIICategory): string {
  return category === "manual" ? TERM_PREFIX : CATEGORY_DEFS[category].pseudonymPrefix;
}

function keyFor(category: PIICategory, text: string): string {
  return `${category}:${CATEGORY_DEFS[category].pseudonymKey(text)}`;
}

function normaliseTerm(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, " ");
}

/** The longest token body we will hold back while streaming, e.g. "POSTCODE_99999". */
const MAX_PENDING = 32;

export function createVault(config: VaultConfig = {}, seed?: VaultSnapshot): Vault {
  const byKey = new Map<string, VaultEntry>();
  // Keyed by the upper-cased token body ("PERSON_1"), which is what a model
  // that dropped the brackets or changed case still lets us recover.
  const byBody = new Map<string, VaultEntry>();
  const counters = new Map<string, number>();

  const prefixes = new Set<string>([TERM_PREFIX]);
  for (const def of Object.values(CATEGORY_DEFS)) prefixes.add(def.pseudonymPrefix);

  const neverRedact = new Set((config.neverRedact ?? []).map(normaliseTerm).filter(Boolean));
  const alwaysRedact = (config.alwaysRedact ?? []).map((t) => t.trim()).filter(Boolean);

  const remember = (entry: VaultEntry) => {
    byKey.set(keyFor(entry.category, entry.original), entry);
    const body = entry.token.slice(1, -1).toUpperCase();
    byBody.set(body, entry);
    const [, prefix, n] = /^(.*)_(\d+)$/.exec(body) ?? [];
    if (prefix && n) counters.set(prefix, Math.max(counters.get(prefix) ?? 0, Number(n)));
  };

  if (seed?.version === 1) {
    for (const entry of seed.entries) remember(entry);
  }

  const entryFor = (category: PIICategory, text: string): VaultEntry => {
    const existing = byKey.get(keyFor(category, text));
    if (existing) return existing;
    const prefix = prefixFor(category);
    const next = (counters.get(prefix) ?? 0) + 1;
    const entry: VaultEntry = { token: `[${prefix}_${next}]`, category, original: text };
    remember(entry);
    return entry;
  };

  // `[PERSON_1]`, `PERSON_1`, `[person_1]`, `Person_1`. The look-arounds keep
  // `XPERSON_12` or `PERSON_123abc` from being read as tokens.
  const prefixAlternation = [...prefixes]
    .sort((a, b) => b.length - a.length)
    .map((p) => p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
    .join("|");
  const tokenRegex = new RegExp(
    `\\[?(?<![\\p{L}\\p{N}_])((?:${prefixAlternation})_\\d+)(?![\\p{L}\\p{N}_])\\]?`,
    "giu"
  );

  const restore = (text: string): string =>
    text.replace(tokenRegex, (whole, body: string) => {
      const entry = byBody.get(body.toUpperCase());
      if (!entry) return whole;
      // Only swallow brackets that belong to the token. A lone `]` after an
      // unbracketed token ("see PERSON_1]") is the model's, not ours.
      const open = whole.startsWith("[");
      const close = whole.endsWith("]");
      if (open !== close) return (open ? "[" : "") + entry.original + (close ? "]" : "");
      return entry.original;
    });

  return {
    pseudonymize(text) {
      const found: PIIMatch[] = findAllMatches(text, config.options);
      for (const term of alwaysRedact) found.push(...findLiteralMatches(text, term, "manual"));

      const matches = resolveOverlaps(found, text).filter(
        (m) => m.category === "manual" || !neverRedact.has(normaliseTerm(m.text))
      );

      let out = "";
      let cursor = 0;
      const replaced: PseudonymizeResult["replaced"] = [];
      for (const match of matches) {
        if (match.start < cursor) continue;
        const entry = entryFor(match.category, match.text);
        out += text.slice(cursor, match.start) + entry.token;
        cursor = match.end;
        replaced.push({ ...entry, start: match.start, end: match.end });
      }
      out += text.slice(cursor);
      return { text: out, replaced };
    },

    reserve(text) {
      for (const m of text.matchAll(/\[([A-Z]+)_(\d+)\]/g)) {
        const [, prefix, n] = m;
        if (!prefixes.has(prefix) || byBody.has(`${prefix}_${n}`)) continue;
        counters.set(prefix, Math.max(counters.get(prefix) ?? 0, Number(n)));
      }
    },

    restore,

    createStreamRestorer() {
      let pending = "";
      return {
        push(chunk) {
          pending += chunk;
          // Hold back a tail that could still grow into a token: an open
          // bracket, or a run of token characters touching the end.
          const tail = /\[?[\p{L}\p{N}_]*$/u.exec(pending);
          let cut = pending.length;
          if (tail && tail[0].length > 0 && tail[0].length <= MAX_PENDING) {
            cut = pending.length - tail[0].length;
          }
          const ready = pending.slice(0, cut);
          pending = pending.slice(cut);
          return restore(ready);
        },
        flush() {
          const rest = restore(pending);
          pending = "";
          return rest;
        },
      };
    },

    entries: () => [...byBody.values()],
    snapshot: () => ({ version: 1, entries: [...byBody.values()] }),
    size: () => byBody.size,
    clear() {
      byKey.clear();
      byBody.clear();
      counters.clear();
    },
  };
}
