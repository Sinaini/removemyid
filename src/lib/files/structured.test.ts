import { describe, expect, it } from "vitest";
import { strFromU8, strToU8, unzipSync, zipSync } from "fflate";
import { redactText } from "@removemyid/core";
import type { ReplacementMode } from "../../types";
import type { Redactor } from "../pipeline/fragments";
import type { FormatId } from "./sniff";
import { redactTextFile } from "./redactTextFile";
import { redactDocxFile } from "./docx";

const redactor =
  (mode: ReplacementMode = "label"): Redactor =>
  async (text, hints) =>
    redactText(text, undefined, undefined, mode, undefined, hints);

async function run(body: string, format: FormatId, mode?: ReplacementMode) {
  const result = await redactTextFile(new File([body], "f"), redactor(mode), format);
  return result.blob.text();
}

describe("CSV", () => {
  it("trusts column headers over the name model", async () => {
    expect(await run("First Name,Last Name,City,Plan\nXiomara,Zilber,Lod,Gold", "csv")).toBe(
      "First Name,Last Name,City,Plan\n[NAME],[NAME],[ADDRESS],Gold"
    );
  });

  it("treats first and last name as one person", async () => {
    expect(await run("First Name,Last Name,Email\nXiomara,Zilber,a@b.com\nXiomara,Zilber,a@b.com", "csv", "pseudonym")).toBe(
      "First Name,Last Name,Email\n[PERSON_1],[PERSON_1],[EMAIL_1]\n[PERSON_1],[PERSON_1],[EMAIL_1]"
    );
  });

  it("does not join numbers in neighbouring columns into a phone number", async () => {
    const text = "low,high\n1200,3400\n";
    expect(await run(text, "csv")).toBe(text);
  });

  it("leaves a product catalogue's name column alone", async () => {
    const text = "name,price\nZorblatt,5\n";
    expect(await run(text, "csv")).toBe(text);
  });
});

describe("JSON", () => {
  it("stays valid when a number is redacted", async () => {
    const out = await run('{"phone": 5435551234, "ok": true, "n": 3}', "json");
    expect(JSON.parse(out)).toEqual({ phone: "[PHONE]", ok: true, n: 3 });
  });

  it("sees through escapes, and leaves the layout alone", async () => {
    expect(await run('{\n  "m": "a\\u0040b.com",\n  "k": "\\u05d0"\n}', "json")).toBe(
      '{\n  "m": "[EMAIL]",\n  "k": "\\u05d0"\n}'
    );
  });

  it("uses keys, including for arrays and JSON Lines", async () => {
    expect(await run('{"lastName":"Zilber"}\n{"fullName":["Xiomara Q"]}', "json")).toBe(
      '{"lastName":"[NAME]"}\n{"fullName":["[NAME]"]}'
    );
  });

  it("falls back to plain text when the file is not JSON", async () => {
    expect(await run("{oops a@b.com", "json")).toBe("{oops [EMAIL]");
  });
});

describe("HTML", () => {
  it("finds values split by tags and hidden by entities", async () => {
    const out = await run("<p>John&nbsp;Smith</p><p>054-<b>399</b>-0303 &amp; more</p>", "html");
    expect(out).toBe("<p>[NAME]</p><p>[PHONE]<b></b> &amp; more</p>");
  });

  it("checks link targets and comments", async () => {
    const out = await run('<a href="mailto:a@b.com">x</a><!-- a@b.com -->', "html");
    expect(out).toBe('<a href="mailto:[EMAIL]">x</a><!-- [EMAIL] -->');
  });
});

describe("DOCX", () => {
  const W = 'xmlns:w="w" xmlns:r="r"';
  const make = (parts: Record<string, string>) =>
    new File(
      [new Uint8Array(zipSync(Object.fromEntries(Object.entries(parts).map(([k, v]) => [k, strToU8(v)]))))],
      "a.docx"
    );
  const open = async (blob: Blob) => {
    const entries = unzipSync(new Uint8Array(await blob.arrayBuffer()));
    return Object.fromEntries(Object.entries(entries).map(([k, v]) => [k, strFromU8(v)]));
  };

  it("redacts a value split across runs, once, and keeps the spacing", async () => {
    const { blob } = await redactDocxFile(
      make({
        "word/document.xml": `<w:document ${W}><w:p><w:r><w:t>Hi Jo</w:t></w:r><w:r><w:rPr><w:b/></w:rPr><w:t>hn Smith is here</w:t></w:r></w:p></w:document>`,
      }),
      redactor()
    );
    expect((await open(blob))["word/document.xml"]).toBe(
      `<w:document ${W}><w:p><w:r><w:t xml:space="preserve">Hi [NAME]</w:t></w:r><w:r><w:rPr><w:b/></w:rPr><w:t xml:space="preserve"> is here</w:t></w:r></w:p></w:document>`
    );
  });

  it("leaves no trace anywhere else in the package", async () => {
    const mail = "dana.levi@example.com";
    const { blob, warnings } = await redactDocxFile(
      make({
        "_rels/.rels": '<Relationships><Relationship Id="t" Type="x/thumbnail" Target="docProps/thumbnail.jpeg"/></Relationships>',
        "docProps/core.xml": "<cp><dc:creator>Dana Levi</dc:creator></cp>",
        "docProps/app.xml": "<P><Company>Levi Ltd</Company></P>",
        "docProps/thumbnail.jpeg": "jpeg Levi",
        "word/document.xml":
          `<w:document ${W}><w:p><w:del w:author="Dana Levi"><w:r><w:delText>${mail}</w:delText></w:r></w:del>` +
          `<w:r><w:instrText> HYPERLINK "mailto:${mail}" </w:instrText></w:r><wp:docPr descr="Photo of ${mail}"/></w:p></w:document>`,
        "word/header1.xml": `<w:hdr ${W}><w:p><w:r><w:t>${mail}</w:t></w:r></w:p></w:hdr>`,
        "word/comments.xml": `<w:comments ${W}><w:comment w:author="Dana Levi" w:initials="DL"><w:p><w:r><w:t>${mail}</w:t></w:r></w:p></w:comment></w:comments>`,
        "word/_rels/document.xml.rels": `<Relationships><Relationship Id="r1" Target="mailto:${mail}" TargetMode="External"/></Relationships>`,
        "word/media/image1.png": "png",
      }),
      redactor()
    );
    const out = await open(blob);
    expect(Object.values(out).join("\n")).not.toMatch(/dana|levi|"DL"/i);
    expect(out["docProps/thumbnail.jpeg"]).toBeUndefined();
    expect(out["_rels/.rels"]).not.toContain("thumbnail");
    expect(out["word/_rels/document.xml.rels"]).toContain('Target="https://redacted.invalid/"');
    expect(warnings.map((w) => w.code)).toEqual(["docx-images"]);
  });

  it("refuses a zip that isn't a Word document", async () => {
    await expect(redactDocxFile(make({ "a.txt": "x" }), redactor())).rejects.toThrow("isn't a Word document");
  });
});
