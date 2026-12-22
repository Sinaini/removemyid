import {
  concatTransformationMatrix,
  drawObject,
  popGraphicsState,
  pushGraphicsState,
  type PDFDocument,
} from "pdf-lib";
import type { PageEncoding } from "./encodePage";

/**
 * Add a page filled by one image.
 *
 * pdf-lib's own embedPng unpacks and recompresses the pixels on every run, which
 * took longer than reading the page. When the encoder has already prepared them
 * they go in as they are.
 */
export async function addImagePage(
  doc: PDFDocument,
  encoding: PageEncoding,
  width: number,
  height: number
): Promise<void> {
  const page = doc.addPage([width, height]);
  const { pixels } = encoding;

  if (!pixels) {
    const image =
      encoding.kind === "jpeg" ? await doc.embedJpg(encoding.bytes) : await doc.embedPng(encoding.bytes);
    page.drawImage(image, { x: 0, y: 0, width, height });
    return;
  }

  const image = doc.context.register(
    doc.context.stream(pixels.deflated, {
      Type: "XObject",
      Subtype: "Image",
      Width: pixels.width,
      Height: pixels.height,
      ColorSpace: "DeviceRGB",
      BitsPerComponent: 8,
      Filter: "FlateDecode",
    })
  );
  page.pushOperators(
    pushGraphicsState(),
    concatTransformationMatrix(width, 0, 0, height, 0, 0),
    drawObject(page.node.newXObject("Page", image)),
    popGraphicsState()
  );
}
