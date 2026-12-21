import type { StreamRestorer, Vault } from "@removemyid/core";
import { restoreDeep } from "./transform";

/**
 * Restores pseudonyms in a Server-Sent Events stream from OpenAI (Chat
 * Completions and Responses), Anthropic (Messages) or any API whose events are
 * JSON.
 *
 * The hard part is that a token like `[PERSON_1]` can arrive as `[PER` +
 * `SON_1]` in two delta events. Each text stream (a choice, a tool call's
 * arguments, a content block) therefore gets its own `StreamRestorer`, which
 * holds back a possible token prefix. Whatever it is still holding when that
 * stream ends is sent as one extra synthetic delta event, shaped like the
 * stream's own deltas, *before* the event that ends it, so clients see a
 * normal stream that simply has one more delta.
 *
 * Events this module doesn't recognise are restored whole (`restoreDeep`),
 * which covers APIs with large self-contained chunks (Gemini) and final
 * summary events (`response.completed`, `message_delta`).
 */

interface Lane {
  restorer: StreamRestorer;
  /** Serialises held-back text as a delta event of this lane's shape. */
  emit: (text: string) => string;
}

type Json = Record<string, any>;

function sse(data: unknown, event?: string): string {
  return (event ? `event: ${event}\n` : "") + `data: ${JSON.stringify(data)}\n\n`;
}

export function createSseRestorer(vault: Vault) {
  const decoder = new TextDecoder();
  let buffer = "";
  const lanes = new Map<string, Lane>();

  const lane = (key: string, emit: Lane["emit"]): Lane => {
    let l = lanes.get(key);
    if (!l) {
      l = { restorer: vault.createStreamRestorer(), emit };
      lanes.set(key, l);
    }
    return l;
  };

  const flushLane = (key: string): string => {
    const l = lanes.get(key);
    if (!l) return "";
    lanes.delete(key);
    const rest = l.restorer.flush();
    return rest ? l.emit(rest) : "";
  };

  const flushWhere = (pred: (key: string) => boolean): string => {
    let out = "";
    for (const key of [...lanes.keys()]) if (pred(key)) out += flushLane(key);
    return out;
  };

  /** Returns any synthetic events to emit before this one; mutates `obj`. */
  const handle = (obj: Json, eventName: string | undefined): string => {
    const type: string | undefined = obj?.type ?? eventName;

    // --- OpenAI Chat Completions ---
    if (Array.isArray(obj?.choices) && obj.object !== "chat.completion") {
      let before = "";
      for (const choice of obj.choices) {
        const i = choice.index ?? 0;
        const delta = choice.delta;
        const base = { id: obj.id, object: obj.object, created: obj.created, model: obj.model };
        if (delta && typeof delta.content === "string") {
          const l = lane(`c${i}`, (text) =>
            sse({ ...base, choices: [{ index: i, delta: { content: text }, finish_reason: null }] })
          );
          delta.content = l.restorer.push(delta.content);
        }
        if (delta && Array.isArray(delta.tool_calls)) {
          for (const tc of delta.tool_calls) {
            const args = tc?.function?.arguments;
            if (typeof args !== "string") continue;
            const t = tc.index ?? 0;
            const l = lane(`c${i}t${t}`, (text) =>
              sse({
                ...base,
                choices: [
                  { index: i, delta: { tool_calls: [{ index: t, function: { arguments: text } }] }, finish_reason: null },
                ],
              })
            );
            tc.function.arguments = l.restorer.push(args);
          }
        }
        if (choice.finish_reason) before += flushWhere((k) => k === `c${i}` || k.startsWith(`c${i}t`));
      }
      return before;
    }

    // --- Anthropic Messages ---
    if (type === "content_block_delta" && obj.delta) {
      const idx = obj.index ?? 0;
      const field = typeof obj.delta.text === "string" ? "text" : typeof obj.delta.partial_json === "string" ? "partial_json" : null;
      if (field) {
        const deltaType = obj.delta.type;
        const l = lane(`a${idx}`, (text) =>
          sse({ type: "content_block_delta", index: idx, delta: { type: deltaType, [field]: text } }, "content_block_delta")
        );
        obj.delta[field] = l.restorer.push(obj.delta[field]);
        return "";
      }
    }
    if (type === "content_block_stop") return flushLane(`a${obj.index ?? 0}`);

    // --- OpenAI Responses API ---
    if (type === "response.output_text.delta" || type === "response.function_call_arguments.delta") {
      const key = `r:${type}:${obj.item_id ?? obj.output_index}:${obj.content_index ?? 0}`;
      const shape = { type, item_id: obj.item_id, output_index: obj.output_index, content_index: obj.content_index };
      const l = lane(key, (text) => sse({ ...shape, delta: text }, type));
      obj.delta = l.restorer.push(obj.delta ?? "");
      return "";
    }
    if (type === "response.output_text.done" || type === "response.function_call_arguments.done") {
      const deltaType = type.replace(/\.done$/, ".delta");
      const key = `r:${deltaType}:${obj.item_id ?? obj.output_index}:${obj.content_index ?? 0}`;
      const before = flushLane(key);
      Object.assign(obj, restoreDeep(obj, vault));
      return before;
    }

    // --- Anything else: restore whole ---
    Object.assign(obj, restoreDeep(obj, vault));
    return "";
  };

  const processEvent = (raw: string): string => {
    const lines = raw.split(/\r?\n/);
    const dataLines: string[] = [];
    const otherLines: string[] = [];
    let eventName: string | undefined;
    for (const line of lines) {
      if (line.startsWith("data:")) dataLines.push(line.slice(5).replace(/^ /, ""));
      else {
        if (line.startsWith("event:")) eventName = line.slice(6).trim();
        otherLines.push(line);
      }
    }
    if (dataLines.length === 0) return raw + "\n\n";

    const data = dataLines.join("\n");
    if (data.trim() === "[DONE]") return flushWhere(() => true) + raw + "\n\n";

    let obj: Json;
    try {
      obj = JSON.parse(data);
    } catch {
      return otherLines.concat(`data: ${vault.restore(data)}`).join("\n") + "\n\n";
    }
    const before = handle(obj, eventName);
    return before + otherLines.concat(`data: ${JSON.stringify(obj)}`).join("\n") + "\n\n";
  };

  return {
    /** Feed raw upstream bytes; returns the rewritten text ready to send. */
    push(chunk: Uint8Array | string): string {
      buffer += typeof chunk === "string" ? chunk : decoder.decode(chunk, { stream: true });
      let out = "";
      let match: RegExpExecArray | null;
      const boundary = /\r?\n\r?\n/g;
      let last = 0;
      while ((match = boundary.exec(buffer))) {
        const raw = buffer.slice(last, match.index);
        last = match.index + match[0].length;
        if (raw.length > 0) out += processEvent(raw);
      }
      buffer = buffer.slice(last);
      return out;
    },
    /** Upstream ended: emit anything still buffered or held back. */
    end(): string {
      let out = "";
      if (buffer.trim()) out += processEvent(buffer);
      buffer = "";
      return out + flushWhere(() => true);
    },
  };
}
