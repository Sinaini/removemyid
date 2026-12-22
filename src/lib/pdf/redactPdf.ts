import "./pdfjsSetup";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";
import { PDFDocument as PdfLibDocument } from "pdf-lib";
import { extractPageText } from "./extractPageText";
import { assessTextLayer, shouldOcr } from "./textDensity";
import { fillQuad } from "./geometry";
import { canvasMeasurer, quadsForMatch } from "./boxes";
import { encodePage, pickEncoding } from "./encodePage";
import { recognizeCached } from "../images/ocrCache";
import { ocrBoxesForMatch } from "../images/ocrText";
import { readFormFields } from "./formFields";
import { hintsFromFields } from "../pipeline/fragments";
import { createClampedCanvas, releaseCanvas } from "../images/canvas";
import { throwIfAborted } from "../pipeline/abort";
import {
  findDocumentMatches,
  createRedactionContext,
  mergeSummaries,
} from "@removemyid/core";
import type {
  ManualSpan,
  RedactedItem,
  ReviewSection,
  RedactionOptions,
  RedactionSummary,
  ReplacementMode,
} from "../../types";

const RENDER_SCALE = 2;

export type PdfWarningCode =
  | "scanned-page"
  | "low-text-density"
  | "bidi-whole-run"
  | "output-large";

export interface PdfWarning {
  code: PdfWarningCode;
  page?: number;
  detail?: string;
}

export interface ProcessedPdf {
  blob: Blob;
  summary: RedactionSummary;
  warnings: PdfWarning[];
  /** The text read from each page, for the review screen. */
  review: ReviewSection[];
}

export interface RedactPdfOptions {
  signal?: AbortSignal;
  onProgress?: (event: { stage: string; current: number; total: number }) => void;
  /**
   * Affects the summary only. The output PDF is a flattened image with solid
   * black boxes drawn on it — there is no text in the file to substitute, so a
   * label or pseudonym cannot appear there. The UI has to say this plainly
   * rather than letting the setting look like it did nothing.
   */
  replacementMode?: ReplacementMode;
  manualSpans?: readonly ManualSpan[];
}

/**
 * Identity of a *reported* value, used to stop the text-layer and OCR passes
 * both listing the same visible thing. Whitespace and case are normalised
 * because OCR routinely differs from the text layer on both.
 */
function reportKey(category: string, text: string): string {
  return `${category}:${text.trim().toLowerCase().replace(/\s+/g, " ")}`;
}

export async function redactPdfFile(
  file: File,
  options?: RedactionOptions,
  excludedIds?: ReadonlySet<string>,
  runOptions: RedactPdfOptions = {}
): Promise<ProcessedPdf> {
  const { signal, onProgress, replacementMode = "redacted", manualSpans } = runOptions;

  // Created once for the whole document, before the page loop, so a pseudonym
  // means the same person on page 1 and page 9.
  const context = createRedactionContext(replacementMode);

  const bytes = await file.arrayBuffer();
  const loadingTask = getDocument({ data: bytes });
  // Without this, cancelling leaves pdf.js parsing in its own worker long after
  // the UI has moved on.
  const onAbort = () => void loadingTask.destroy();
  signal?.addEventListener("abort", onAbort, { once: true });

  const warnings: PdfWarning[] = [];
  const review: ReviewSection[] = [];

  try {
    const pdf = await loadingTask.promise.catch((error: unknown) => {
      throwIfAborted(signal);
      if (error instanceof Error && error.name === "PasswordException") {
        throw new Error("That PDF is password-protected. Save a copy without the password and try again.");
      }
      throw error;
    });
    const outDoc = await PdfLibDocument.create();
    const pageSummaries: RedactionSummary[] = [];

    for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
      throwIfAborted(signal);
      onProgress?.({ stage: "Reading page", current: pageNum, total: pdf.numPages });

      const page = await pdf.getPage(pageNum);
      let canvas: HTMLCanvasElement | null = null;

      try {
        const baseViewport = page.getViewport({ scale: 1 });
        // The clamp lives in createClampedCanvas, so the render scale is chosen
        // against the same ceiling the canvas will actually be allocated with.
        const wanted = page.getViewport({ scale: RENDER_SCALE });
        const clamped = createClampedCanvas(wanted.width, wanted.height);
        canvas = clamped.canvas;
        const ctx = clamped.ctx;

        const scale = RENDER_SCALE * clamped.scale;
        const viewport = page.getViewport({ scale });

        const pageText = await extractPageText(page, viewport);
        const { styles } = pageText;
        const form = await readFormFields(page, viewport, pageText.text.length);
        const text = pageText.text + form.text;
        const items = [...pageText.items, ...form.items];
        throwIfAborted(signal);

        // "print" intent avoids pdf.js's interactive rendering path, which can
        // stall indefinitely on a backgrounded/inactive tab.
        const renderTask = page.render({
          canvas: null,
          canvasContext: ctx,
          viewport,
          intent: "print",
        });
        const cancelRender = () => renderTask.cancel();
        signal?.addEventListener("abort", cancelRender, { once: true });
        try {
          await renderTask.promise;
        } finally {
          signal?.removeEventListener("abort", cancelRender);
        }
        throwIfAborted(signal);

        const density = assessTextLayer(pageText.items, viewport);

        // OCR runs *in addition to* the text layer, not only when it is empty: a
        // scan carrying one stamped header used to skip OCR entirely and go out
        // unredacted. It runs before any box is drawn, because its result is
        // cached and must not depend on what was redacted this time.
        let ocr = null;
        if (shouldOcr(density)) {
          onProgress?.({
            stage: "Reading page with text recognition",
            current: pageNum,
            total: pdf.numPages,
          });
          ocr = await recognizeCached(file, pageNum, canvas);
          throwIfAborted(signal);
          warnings.push({
            code: "scanned-page",
            page: pageNum,
            detail:
              "Some pages had little or no selectable text, so they were read with OCR. OCR can miss text that is blurry, handwritten or heavily styled — check the result.",
          });
        }

        ctx.fillStyle = "#000000";
        const measurer = canvasMeasurer(ctx);

        // Items the text layer reported, by value, so the OCR pass can tell which
        // of its findings are genuinely new.
        const reported = new Map<string, RedactedItem[]>();

        if (items.length > 0) {
          review.push({ page: pageNum, source: "text", text });
          const matches = findDocumentMatches(
            text,
            options,
            manualSpans,
            pageNum,
            hintsFromFields(form.fields, text)
          );
          // Summarised over every match, kept ones included, so that keeping a
          // value can be undone.
          const summary = context.summarize(matches, pageNum, "text", excludedIds);
          pageSummaries.push(summary);

          let anyWholeRun = false;
          for (const item of summary.items) {
            const key = reportKey(item.category, item.text);
            reported.set(key, [...(reported.get(key) ?? []), item]);
            if (item.kept) continue;

            const { quads, usedWholeRun } = quadsForMatch(measurer, item, items, styles);
            if (usedWholeRun) anyWholeRun = true;
            for (const quad of quads) fillQuad(ctx, quad);
          }
          if (anyWholeRun) {
            warnings.push({
              code: "bidi-whole-run",
              page: pageNum,
              detail:
                "Right-to-left text was covered a whole run at a time, which can black out slightly more than the matched value.",
            });
          }
        }

        if (ocr) {
          review.push({ page: pageNum, source: "ocr", text: ocr.text });
          const matches = findDocumentMatches(ocr.text, options, manualSpans, pageNum);

          // The same visible value must not be listed twice just because both
          // passes found it, or the counts are inflated.
          const isNovel = (m: { category: string; text: string }) =>
            !reported.has(reportKey(m.category, m.text));
          const summary = context.summarize(matches.filter(isNovel), pageNum, "ocr", excludedIds);
          for (const match of matches) {
            const twins = reported.get(reportKey(match.category, match.text));
            if (!twins) continue;
            summary.items.push({
              ...twins[0],
              start: match.start,
              end: match.end,
              source: "ocr",
              duplicate: true,
              kept: twins.every((twin) => twin.kept),
            });
          }
          pageSummaries.push(summary);

          // Every OCR match still gets a box. Over-covering is the safe
          // direction, and there is no reliable way to know that a text-layer
          // box already covers this glyph.
          for (const item of summary.items) {
            if (item.kept) continue;
            for (const box of ocrBoxesForMatch(item, ocr.words)) {
              ctx.fillRect(box.x0, box.y0, box.x1 - box.x0, box.y1 - box.y0);
            }
          }
        }

        const encoding = await encodePage(canvas, pickEncoding(canvas, density.looksScanned));
        const image =
          encoding.kind === "jpeg"
            ? await outDoc.embedJpg(encoding.bytes)
            : await outDoc.embedPng(encoding.bytes);

        const pageWidthPt = baseViewport.width;
        const pageHeightPt = baseViewport.height;
        const outPage = outDoc.addPage([pageWidthPt, pageHeightPt]);
        outPage.drawImage(image, {
          x: 0,
          y: 0,
          width: pageWidthPt,
          height: pageHeightPt,
        });
      } finally {
        // A 4096x4096 canvas is ~67MB. Without releasing each page's surface,
        // a long document accumulates hundreds of megabytes and crashes the tab
        // on mobile Safari.
        releaseCanvas(canvas);
        page.cleanup();
      }
    }

    const outBytes = await outDoc.save();
    const blob = new Blob([new Uint8Array(outBytes)], { type: "application/pdf" });

    if (blob.size > file.size * 3 && blob.size > 5 * 1024 * 1024) {
      warnings.push({
        code: "output-large",
        detail:
          "The redacted PDF is much larger than the original, because every page is rebuilt as a flattened image.",
      });
    }

    return { blob, summary: mergeSummaries(pageSummaries), warnings, review };
  } finally {
    signal?.removeEventListener("abort", onAbort);
    // Each run parses the file again, so its worker has to be shut down.
    void loadingTask.destroy();
  }
}
