import { TextViewBuilder, type TextView } from "../pipeline/offsetMap";
import { decodeEntities, encodeEntities, splice } from "./markup";

// HTML, read the way a reader sees it. In the raw source a value can be split
// by tags (`054-<b>399</b>-0303`) or hidden by entities (`John&nbsp;Smith`), and
// neither matched any detector.

interface HtmlFragment {
  start: number;
  end: number;
  value: string;
  /** Script, style and comment bodies are written back without entities. */
  raw: boolean;
}

export interface HtmlDoc {
  source: string;
  fragments: HtmlFragment[];
  view: TextView;
}

const TOKEN_RE =
  /<!--([\s\S]*?)(?:-->|$)|<(script|style)\b(?:[^>"']|"[^"]*"|'[^']*')*>([\s\S]*?)(?:<\/\2\s*>|$)|<\/?([a-zA-Z][\w:-]*)(?:[^>"']|"[^"]*"|'[^']*')*>|<![^>]*>|[^<]+|</gi;
const ATTR_RE = /([\w:@.-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/g;

/** Tags that don't break the text they sit in. Everything else ends the line. */
const INLINE = new Set(
  "a abbr b bdi bdo big cite code data dfn em font i ins del kbd label mark q s samp small span strong sub sup time tt u var wbr".split(" ")
);
/** Attributes that are never free text; skipping them keeps the review readable. */
const STRUCTURAL = /^(?:class|id|style|type|rel|lang|dir|width|height|role|target|charset|colspan|rowspan|for|tabindex|xmlns.*|http-equiv|media|srcset|method|d|viewbox|fill|stroke.*)$/i;

export function parseHtml(source: string): HtmlDoc {
  const fragments: HtmlFragment[] = [];
  const attributes: HtmlFragment[] = [];
  const builder = new TextViewBuilder();
  let atBreak = true;

  const add = (fragment: HtmlFragment) => {
    builder.push(fragment.value, fragment.start, fragment.end, fragments.length);
    fragments.push(fragment);
  };
  const lineBreak = () => {
    if (!atBreak) builder.pushSeparator("\n");
    atBreak = true;
  };
  const addAttributes = (tag: string, offset: number) => {
    for (const m of tag.matchAll(ATTR_RE)) {
      const value = m[2] ?? m[3] ?? m[4];
      if (!value?.trim() || STRUCTURAL.test(m[1]) || value.startsWith("data:")) continue;
      const quoted = m[4] === undefined;
      const end = offset + m.index + m[0].length - (quoted ? 1 : 0);
      attributes.push({ start: end - value.length, end, value: decodeEntities(value), raw: false });
    }
  };

  for (const m of source.matchAll(TOKEN_RE)) {
    const [whole, comment, block, body, tag] = m;
    const end = m.index + whole.length;
    if (comment !== undefined || block) {
      const text = comment ?? body ?? "";
      const at = comment !== undefined ? m.index + 4 : m.index + whole.indexOf(text, whole.indexOf(">") + 1);
      if (block) addAttributes(whole.slice(0, at - m.index), m.index);
      if (!text.trim() || block?.toLowerCase() === "style") continue;
      lineBreak();
      add({ start: at, end: at + text.length, value: text, raw: true });
      atBreak = false;
      lineBreak();
    } else if (tag) {
      if (!INLINE.has(tag.toLowerCase())) lineBreak();
      if (whole[1] !== "/") addAttributes(whole, m.index);
    } else if (whole[1] !== "!") {
      const value = decodeEntities(whole);
      add({ start: m.index, end, value, raw: false });
      atBreak = value.endsWith("\n");
    }
  }

  // Attribute values go last, one per line, so `href="mailto:..."` doesn't
  // interrupt the sentence the link is in.
  for (const attribute of attributes) {
    lineBreak();
    add(attribute);
    atBreak = false;
  }
  return { source, fragments, view: builder.build() };
}

export function serializeHtml(doc: HtmlDoc, changed: ReadonlyMap<number, string>): string {
  return splice(
    doc.source,
    [...changed].map(([ref, value]) => {
      const { start, end, raw } = doc.fragments[ref];
      return { start, end, text: raw ? value : encodeEntities(value) };
    })
  );
}
