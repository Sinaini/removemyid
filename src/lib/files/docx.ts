import { strFromU8, strToU8, unzipSync, zipSync, type Zippable } from "fflate";
import { TextViewBuilder } from "../pipeline/offsetMap";
import { rewriteFragments, type Redactor } from "../pipeline/fragments";
import type { RedactionSummary } from "../../types";
import { decodeEntities, encodeEntities, splice } from "./markup";
import { DOCX_MIME } from "./sniff";

// Word documents.
//
// A .docx is a zip of XML parts, and the text on the page is only one of the
// places personal data lives. Headers, comments, tracked deletions, link
// targets, field codes, alt text, author names, document properties and the
// first-page thumbnail are all in the file, and most are invisible in Word.
// Each is either run through the detectors or removed.

const MAX_UNPACKED_BYTES = 300 * 1024 * 1024;

export interface ProcessedDocx {
  blob: Blob;
  summary: RedactionSummary;
  warnings: { code: string; detail: string }[];
  sourceText: string;
}

interface DocxFragment {
  part: string;
  start: number;
  end: number;
  value: string;
  kind: "text" | "attribute" | "link";
  /** Start of the opening tag, for text whose spacing must be preserved. */
  tagStart?: number;
}

const TOKEN_RE = /<(\/?)([\w:.-]+)((?:[^>"']|"[^"]*"|'[^']*')*?)(\/?)>|[^<]+/g;
const VISIBLE_TEXT = new Set(["w:t", "w:delText", "a:t", "m:t"]);
const HIDDEN_TEXT = new Set(["w:instrText", "w:delInstrText", "c:v"]);
const LINE_END = new Set(["w:p", "a:p", "w:tr"]);
const TEXT_ATTR_RE = /\s(descr|title|alt|w:tooltip|string)="([^"]*)"/g;
/** Who wrote a comment or tracked change. Personal by definition, so always removed. */
const AUTHOR_RE = /\s(w:author|w:initials|w15:author|w15:userId|w15:providerId|w16du:author)="[^"]*"/g;

const EMPTY_PROPERTIES: Record<string, string> = {
  "docProps/core.xml":
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties"/>',
  "docProps/app.xml":
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties"/>',
  "docProps/custom.xml":
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/custom-properties"/>',
};

const isReadable = (path: string) =>
  path.endsWith(".rels") ||
  /^customXml\/item\d+\.xml$/.test(path) ||
  (/^word\/.+\.xml$/.test(path) &&
    !/^word\/(?:styles|stylesWithEffects|fontTable|webSettings|numbering|theme\/.*)\.xml$/.test(path));

/** The body first, so the review reads like the document. */
function partOrder(path: string): number {
  if (path === "word/document.xml") return 0;
  if (/^word\/header/.test(path)) return 1;
  if (/^word\/foot/.test(path)) return 2;
  return path.endsWith(".rels") ? 4 : 3;
}

export async function redactDocxFile(file: File, redact: Redactor): Promise<ProcessedDocx> {
  let unpacked = 0;
  let entries: Record<string, Uint8Array>;
  try {
    entries = unzipSync(new Uint8Array(await file.arrayBuffer()), {
      filter: (entry) => {
        unpacked += entry.originalSize;
        if (unpacked > MAX_UNPACKED_BYTES) throw new Error("too-large");
        return !entry.name.endsWith("/");
      },
    });
  } catch (error) {
    throw new Error(
      error instanceof Error && error.message === "too-large"
        ? "That Word document is too large to process in the browser."
        : "That Word document could not be opened. It may be damaged."
    );
  }
  if (!entries["word/document.xml"]) {
    throw new Error("That file is named .docx but isn't a Word document.");
  }

  const parts = new Map<string, string>();
  for (const path of Object.keys(entries).filter(isReadable).sort((a, b) => partOrder(a) - partOrder(b))) {
    parts.set(path, strFromU8(entries[path]).replace(AUTHOR_RE, (_, name) => ` ${name}="Author"`));
  }

  const fragments: DocxFragment[] = [];
  const hidden: DocxFragment[] = [];
  const builder = new TextViewBuilder();
  const add = (fragment: DocxFragment) => {
    builder.push(fragment.value, fragment.start, fragment.end, fragments.length);
    fragments.push(fragment);
  };
  for (const [path, xml] of parts) readPart(path, xml, builder, add, hidden);
  // Text that isn't on the page goes last, one value per line.
  for (const fragment of hidden) {
    builder.pushSeparator("\n");
    add(fragment);
  }

  const view = builder.build();
  const result = await redact(view.text);
  const changed = rewriteFragments(view, fragments.map((f) => f.value), result, false);

  const edits = new Map<string, { start: number; end: number; text: string }[]>();
  for (const [ref, value] of changed) {
    const { part, start, end, kind, tagStart } = fragments[ref];
    const list = edits.get(part) ?? [];
    if (kind === "link") {
      // Word reports the whole file as corrupt if a link target isn't a valid
      // URI, and "mailto:[REDACTED]" isn't one.
      list.push({ start, end, text: "https://redacted.invalid/" });
    } else if (tagStart !== undefined) {
      // Without this Word drops the leading space left by a removed first word.
      const name = /^<([\w:.-]+)/.exec(parts.get(part)!.slice(tagStart, start))![1];
      list.push({ start: tagStart, end, text: `<${name} xml:space="preserve">${encodeEntities(value)}` });
    } else {
      list.push({ start, end, text: encodeEntities(value) });
    }
    edits.set(part, list);
  }

  const output: Zippable = {};
  let images = 0;
  let embedded = 0;
  for (const [path, bytes] of Object.entries(entries)) {
    // A picture of the first page, saved before anything was redacted.
    if (/^docProps\/thumbnail\./.test(path)) continue;
    if (/^word\/media\//.test(path)) images += 1;
    if (/^word\/(?:embeddings|activeX|afchunk)/i.test(path)) embedded += 1;

    const xml = parts.get(path);
    if (EMPTY_PROPERTIES[path]) output[path] = strToU8(EMPTY_PROPERTIES[path]);
    else if (xml === undefined) output[path] = bytes;
    else {
      const edited = splice(xml, edits.get(path) ?? []);
      output[path] = strToU8(
        path === "_rels/.rels" ? edited.replace(/<Relationship\b[^>]*thumbnail[^>]*\/>/g, "") : edited
      );
    }
  }

  const warnings: ProcessedDocx["warnings"] = [];
  if (images > 0) {
    warnings.push({
      code: "docx-images",
      detail: `This document contains ${images} ${images === 1 ? "picture" : "pictures"}. Text inside pictures was not checked. If one shows personal data, save the document as a PDF and redact that, or remove the picture.`,
    });
  }
  if (embedded > 0) {
    warnings.push({
      code: "docx-embedded",
      detail:
        "This document has other files embedded in it, such as a spreadsheet behind a chart. Those were not checked and are still in the download.",
    });
  }

  return {
    blob: new Blob([new Uint8Array(zipSync(output))], { type: DOCX_MIME }),
    summary: result.summary,
    warnings,
    sourceText: view.text,
  };
}

function readPart(
  part: string,
  xml: string,
  builder: TextViewBuilder,
  add: (fragment: DocxFragment) => void,
  hidden: DocxFragment[]
): void {
  const anyText = part.startsWith("customXml/");
  let open: { name: string; start: number } | null = null;

  const attribute = (offset: number, whole: string, value: string, kind: DocxFragment["kind"]) => {
    if (!value.trim()) return;
    const end = offset + whole.length - 1;
    hidden.push({ part, start: end - value.length, end, value: decodeEntities(value), kind });
  };

  for (const m of xml.matchAll(TOKEN_RE)) {
    const [whole, closing, name, attrs, selfClosing] = m;

    if (name === undefined) {
      const fragment: DocxFragment = {
        part,
        start: m.index,
        end: m.index + whole.length,
        value: decodeEntities(whole),
        kind: "text",
      };
      if (open && VISIBLE_TEXT.has(open.name)) add({ ...fragment, tagStart: open.start });
      else if ((anyText && whole.trim()) || (open && HIDDEN_TEXT.has(open.name))) hidden.push(fragment);
      continue;
    }

    if (closing) {
      open = null;
      if (LINE_END.has(name)) builder.pushSeparator("\n");
      else if (name === "w:tc") builder.pushSeparator("\t");
      continue;
    }

    open = selfClosing ? null : { name, start: m.index };
    if (name === "w:br" || name === "w:cr") builder.pushSeparator("\n");
    else if (name === "w:tab") builder.pushSeparator("\t");
    // Word writes these as elements, so a phone number typed with
    // non-breaking hyphens is otherwise read as three separate numbers.
    else if (name === "w:noBreakHyphen") builder.pushSeparator("-");

    const attrsAt = m.index + 1 + name.length;
    if (part.endsWith(".rels")) {
      const target = /\sTarget="([^"]*)"/.exec(attrs);
      if (target && /TargetMode="External"/.test(attrs)) {
        attribute(attrsAt + target.index, target[0], target[1], "link");
      }
      continue;
    }
    for (const a of attrs.matchAll(TEXT_ATTR_RE)) attribute(attrsAt + a.index, a[0], a[2], "attribute");
    if (name === "w:docVar") {
      const value = /\sw:val="([^"]*)"/.exec(attrs);
      if (value) attribute(attrsAt + value.index, value[0], value[1], "attribute");
    }
  }
}
