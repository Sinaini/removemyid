import { deflateSync } from "node:zlib";
import { PDFDocument } from "pdf-lib";
import { expect, it } from "vitest";
import { addImagePage } from "./embedPage";

it("writes prepared pixels into the page unchanged", async () => {
  const doc = await PDFDocument.create();
  // Two pixels: red, blue.
  const deflated = new Uint8Array(deflateSync(Buffer.from([255, 0, 0, 0, 0, 255])));
  await addImagePage(
    doc,
    { kind: "png", bytes: new Uint8Array(), mimeType: "image/png", pixels: { width: 2, height: 1, deflated } },
    200,
    100
  );
  const bytes = await doc.save({ useObjectStreams: false });

  expect(Buffer.from(bytes).includes(Buffer.from(deflated))).toBe(true);
  expect((await PDFDocument.load(bytes)).getPage(0).getSize()).toEqual({ width: 200, height: 100 });
});
