import type { RedactionSummary } from "../../types";
import { decodeTextFile, encodeText, type TextEncodingId } from "./decodeText";
import { parseCsv, csvTextView, serializeCsv, type CsvDoc } from "./csv";
import { parseJsonDoc, serializeJson } from "./json";
import { parseHtml, serializeHtml } from "./html";
import type { TextView } from "../pipeline/offsetMap";
import {
  hintsFromFields,
  rewriteFragments,
  type NamedField,
  type Redactor,
} from "../pipeline/fragments";
import type { FormatId } from "./sniff";

export interface ProcessedTextFile {
  blob: Blob;
  summary: RedactionSummary;
  warnings: { code: string; detail: string }[];
  /**
   * The decoded source text the detectors ran on. Surfaced so the review screen
   * can show the document with matches highlighted in place, and so a manual
   * selection maps to the same offsets the pipeline uses.
   */
  sourceText: string;
}

export async function redactTextFile(
  file: File,
  redact: Redactor,
  formatId: FormatId = "text",
  mimeType?: string,
  forcedEncoding?: TextEncodingId
): Promise<ProcessedTextFile> {
  const decoded = await decodeTextFile(file, forcedEncoding);
  const warnings: { code: string; detail: string }[] = [];

  if (decoded.guessed) {
    warnings.push({
      code: "encoding-guessed",
      detail: `This file isn't valid UTF-8, so it was read as ${decoded.encoding}. If the text below looks garbled, that guess was wrong.`,
    });
  }

  const type = mimeType || file.type || "text/plain";
  const { output, summary, sourceText } = await redactDecoded(decoded.text, redact, formatId);
  const blob = new Blob([encodeText(output, decoded.hadBom)], { type });
  return { blob, summary, warnings, sourceText };
}

/**
 * Structured formats are rebuilt value by value rather than by splicing the raw
 * text, so a replacement can never break the file. `sourceText` is the view the
 * detectors saw, not the raw file: its offsets must line up with the matches.
 */
async function redactDecoded(
  text: string,
  redact: Redactor,
  formatId: FormatId
): Promise<{ output: string; summary: RedactionSummary; sourceText: string }> {
  if (formatId === "csv") {
    const doc = parseCsv(text);
    const view = csvTextView(doc);
    const result = await redact(view.text, hintsFromFields(csvFields(doc, view), view.text));
    const changed = rewriteFragments(view, doc.cells.map((c) => c.value), result, true);
    return { output: serializeCsv(doc, changed), summary: result.summary, sourceText: view.text };
  }

  if (formatId === "json") {
    const doc = parseJsonDoc(text);
    if (doc) {
      const result = await redact(doc.view.text, hintsFromFields(doc.fields, doc.view.text));
      const changed = rewriteFragments(doc.view, doc.tokens.map((t) => t.value), result, true);
      return { output: serializeJson(doc, changed), summary: result.summary, sourceText: doc.view.text };
    }
  }

  if (formatId === "html") {
    const doc = parseHtml(text);
    const result = await redact(doc.view.text);
    const changed = rewriteFragments(doc.view, doc.fragments.map((f) => f.value), result, false);
    return { output: serializeHtml(doc, changed), summary: result.summary, sourceText: doc.view.text };
  }

  const { redactedText, summary } = await redact(text);
  return { output: redactedText, summary, sourceText: text };
}

/** Each data cell with its column's header. Harmless when there is no header row. */
function csvFields(doc: CsvDoc, view: TextView): NamedField[] {
  const headers = new Map<number, string>();
  const viewStart = new Map(view.segments.map((s) => [s.ref, s.viewStart]));
  const fields: NamedField[] = [];
  doc.cells.forEach((cell, ref) => {
    if (cell.row === 0) {
      headers.set(cell.col, cell.value);
      return;
    }
    const name = headers.get(cell.col);
    const start = viewStart.get(ref);
    if (name && start !== undefined) fields.push({ name, value: cell.value, start, group: cell.row });
  });
  return fields;
}
