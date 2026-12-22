import { TextViewBuilder, type TextView } from "../pipeline/offsetMap";
import type { NamedField } from "../pipeline/fragments";

// JSON, read as JSON.
//
// As plain text it had two problems. A phone number stored as a number became
// `"phone":[REDACTED]`, which no parser accepts. And escapes hid values from
// the detectors: "dana\u0040x.com" is an email address to everything except a
// regex reading the raw file.

interface JsonToken {
  start: number;
  end: number;
  value: string;
}

export interface JsonDoc {
  source: string;
  tokens: JsonToken[];
  view: TextView;
  fields: NamedField[];
}

const TOKEN_RE =
  /\s+|"(?:[^"\\]+|\\.)*"|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?|true|false|null|[{}[\],:]/y;

/** Returns null when the text isn't JSON (or JSON Lines), so it can be read as text. */
export function parseJsonDoc(source: string): JsonDoc | null {
  const tokens: JsonToken[] = [];
  const fields: NamedField[] = [];
  const builder = new TextViewBuilder();
  // The key that names values at each depth. An array's items inherit its key.
  const stack: { key: string; group: number }[] = [];
  let context = { key: "", group: 0 };
  let groups = 0;
  let afterKey = false;

  TOKEN_RE.lastIndex = 0;
  while (TOKEN_RE.lastIndex < source.length) {
    const start = TOKEN_RE.lastIndex;
    const raw = TOKEN_RE.exec(source)?.[0];
    if (raw === undefined) return null;
    const char = raw[0];

    if (char === "{" || char === "[") {
      stack.push(context);
      context = char === "{" ? { key: "", group: ++groups } : { ...context };
      afterKey = false;
    } else if (char === "}" || char === "]") {
      const parent = stack.pop();
      if (!parent) return null;
      context = parent;
    } else if (char === '"' || char === "-" || (char >= "0" && char <= "9")) {
      let value = raw;
      if (char === '"') {
        try {
          value = JSON.parse(raw) as string;
        } catch {
          return null;
        }
      }
      const end = start + raw.length;
      const isKey = char === '"' && /^\s*:/.test(source.slice(end, end + 64));

      // " = " rather than ": ", so a key such as "name" isn't read as a form
      // label. Keys are judged by hintsFromFields, which sees their siblings.
      if (!builder.isEmpty) builder.pushSeparator(afterKey ? " = " : "\n");
      if (isKey) context.key = value;
      else if (context.key) {
        fields.push({ name: context.key, value, start: builder.currentLength, group: context.group });
      }
      builder.push(value, start, end, tokens.length);
      tokens.push({ start, end, value });
      afterKey = isKey;
    } else if (char === "t" || char === "f" || char === "n") {
      afterKey = false;
    }
  }

  if (stack.length > 0) return null;
  return { source, tokens, view: builder.build(), fields };
}

/** Changed values are always written as strings: a placeholder is not a number. */
export function serializeJson(doc: JsonDoc, changed: ReadonlyMap<number, string>): string {
  let out = "";
  let cursor = 0;
  doc.tokens.forEach((token, i) => {
    const value = changed.get(i);
    if (value === undefined) return;
    out += doc.source.slice(cursor, token.start) + JSON.stringify(value);
    cursor = token.end;
  });
  return out + doc.source.slice(cursor);
}
