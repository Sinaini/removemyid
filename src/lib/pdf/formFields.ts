import type { PDFPageProxy, PageViewport } from "pdfjs-dist";
import type { PdfTextItem } from "./extractPageText";
import type { NamedField } from "../pipeline/fragments";
import { ASCENT_RATIO, DESCENT_RATIO } from "./boxes";

// Filled-in form fields and typed comments.
//
// These are PDF annotations. pdf.js draws them on the page but leaves them out
// of getTextContent(), so a filled-in form came back with every answer still
// readable and a summary saying nothing was found.

interface RawAnnotation {
  subtype?: string;
  rect?: number[];
  fieldName?: string;
  alternativeText?: string;
  fieldValue?: unknown;
  contentsObj?: { str?: string };
  textContent?: string[];
  hidden?: boolean;
}

export interface FormFieldText {
  text: string;
  items: PdfTextItem[];
  fields: NamedField[];
}

function textOf(annotation: RawAnnotation): string {
  if (annotation.subtype === "Widget") {
    const value = annotation.fieldValue;
    return (Array.isArray(value) ? value : [value]).filter((v) => typeof v === "string").join("\n");
  }
  if (annotation.subtype === "FreeText") {
    return annotation.contentsObj?.str || (annotation.textContent ?? []).join("\n");
  }
  return "";
}

/**
 * Text to append to the page's own, starting at `offset`. A match anywhere in a
 * field covers the whole field: its text is laid out by the viewer, so the
 * position of a single word inside it isn't known.
 */
export async function readFormFields(
  page: PDFPageProxy,
  viewport: PageViewport,
  offset: number
): Promise<FormFieldText> {
  const items: PdfTextItem[] = [];
  const fields: NamedField[] = [];
  let text = "";

  const annotations = (await page.getAnnotations({ intent: "print" })) as RawAnnotation[];
  annotations.forEach((annotation, group) => {
    const value = textOf(annotation);
    if (!value.trim() || annotation.hidden || annotation.rect?.length !== 4) return;
    // Checkboxes and radio buttons report their export value, not text.
    if (value === "Off") return;

    if (offset + text.length > 0) text += "\n";
    const start = offset + text.length;
    text += value;

    const [ax, ay, bx, by] = annotation.rect;
    const [x0, y0] = viewport.convertToViewportPoint(ax, ay);
    const [x1, y1] = viewport.convertToViewportPoint(bx, by);
    const bottom = Math.max(y0, y1);
    const emDev = Math.abs(y1 - y0) / (ASCENT_RATIO + DESCENT_RATIO);
    items.push({
      str: value,
      start,
      end: start + value.length,
      transform: [],
      width: 0,
      height: 0,
      fontName: "",
      frame: {
        origin: [Math.min(x0, x1), bottom - emDev * DESCENT_RATIO],
        advance: [1, 0],
        up: [0, -1],
        widthDev: Math.abs(x1 - x0),
        emDev,
      },
      rtl: false,
      whole: true,
    });
    const name = annotation.alternativeText || annotation.fieldName?.split(".").pop() || "";
    if (name) fields.push({ name: name.replace(/\[\d+\]$/, ""), value, start, group });
  });

  return { text, items, fields };
}
