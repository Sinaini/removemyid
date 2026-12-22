import { getOcrWorker } from "./ocrSetup";
import { flattenWords, type OcrText } from "./ocrText";

// OCR takes seconds per page and its result depends only on the pixels, but the
// whole pipeline re-runs each time someone keeps or adds a redaction. Caching it
// per file makes the review usable on scans. It also makes offsets stable: a
// second recognition isn't guaranteed to return identical text.
//
// Keyed weakly by the File, so the text is released with the file.
const cache = new WeakMap<File, Map<string, OcrText>>();

/** `canvas` must hold the untouched page: nothing may be drawn on it before this. */
export async function recognizeCached(
  file: File,
  page: number,
  canvas: HTMLCanvasElement
): Promise<OcrText> {
  const pages = cache.get(file) ?? new Map<string, OcrText>();
  cache.set(file, pages);

  const key = `${page}:${canvas.width}x${canvas.height}`;
  const known = pages.get(key);
  if (known) return known;

  const worker = await getOcrWorker();
  const { data } = await worker.recognize(canvas, {}, { blocks: true });
  const result = flattenWords(data);
  pages.set(key, result);
  return result;
}
