import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  CATEGORY_DEFS,
  GROUP_LABELS,
  REPLACEMENT_MODE_HINTS,
  REPLACEMENT_MODE_LABELS,
} from "@removemyid/core";
import { DE } from "./de";
import { langOf, localPath, otherLanguage, translate, translateMessage } from ".";

const files = readdirSync("src", { recursive: true, encoding: "utf8" })
  .filter((name) => /\.tsx?$/.test(name) && !/\.test\.|i18n/.test(name))
  .map((name) => ({ name: name.replaceAll("\\", "/"), text: readFileSync(join("src", name), "utf8") }));
const inLib = files.filter((f) => f.name.startsWith("lib/") || f.name.startsWith("hooks/"));

const strings = (source: string, pattern: RegExp) =>
  [...source.matchAll(pattern)].map((m) => JSON.parse(`"${m[1]}"`) as string);
const used = files.flatMap((f) => strings(f.text, /\bt\(\s*"((?:[^"\\]|\\.)*)"/g));

/** What the redaction code can put on screen: messages, with each value as {}. */
const shape = (text: string) => text.replace(/\$?\{[^}]*\}/g, "{}");
const messages = inLib
  .flatMap((f) => [
    ...f.text.matchAll(/(?:detail|stage):\s*(["`])((?:(?!\1)[^\\]|\\.)+)\1/g),
    ...f.text.matchAll(/new Error\(\s*(["`])((?:(?!\1)[^\\]|\\.)+)\1/g),
  ])
  .map((m) => shape(m[2]));

// Faults in the browser itself. The page shows a general message for these.
const INTERNAL = [
  "too-large",
  "Could not acquire a 2D canvas context",
  "Failed to encode the redacted image",
  "Failed to rasterize page to an image",
  "Redaction worker is not ready",
];

const core = [
  ...Object.values(CATEGORY_DEFS).flatMap((d) => [d.singular, d.plural]),
  ...Object.values(GROUP_LABELS),
  ...Object.values(REPLACEMENT_MODE_HINTS),
  // The placeholder that is written into the file, not a text of the page.
  ...Object.values(REPLACEMENT_MODE_LABELS).filter((label) => label !== "[REDACTED]"),
];

describe("German texts", () => {
  it("finds the texts in the code (guards the tests below)", () => {
    expect(used.length).toBeGreaterThan(80);
    expect(messages.length).toBeGreaterThan(12);
  });

  it("covers every text on the tool's screens", () => {
    expect([...used, ...core].filter((text) => !DE[text])).toEqual([]);
  });

  it("covers every warning, error and progress step", () => {
    const shapes = new Set(Object.keys(DE).map(shape));
    expect(messages.filter((m) => !shapes.has(m) && !INTERNAL.includes(m))).toEqual([]);
  });

  it("only uses values the English text has", () => {
    const names = (text: string) => [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]);
    for (const [en, de] of Object.entries(DE)) {
      for (const name of names(de)) expect(names(en), en).toContain(name);
    }
  });

  it("has no entry whose English text is gone", () => {
    const known = new Set([...used, ...core]);
    const source = inLib.map((f) => f.text).join("\n").replace(/\$\{[^}]*\}/g, "{}");
    const zip = /^(.+) aren't supported yet\./;
    const gone = Object.keys(DE).filter(
      (key) => !known.has(key) && !source.includes(shape(key)) && !source.includes(`"${zip.exec(key)?.[1]}"`)
    );
    expect(gone).toEqual([]);
  });
});

describe("translate", () => {
  it("fills in values", () => {
    expect(translate("de", "Found {n} items to redact", { n: 4 })).toBe("4 Stellen zum Schwärzen gefunden");
    expect(translate("en", "Found {n} items to redact", { n: 4 })).toBe("Found 4 items to redact");
  });

  it("does not treat a value as a placeholder", () => {
    expect(translate("en", "Keep {text} visible", { text: "$& {n}" })).toBe("Keep $& {n} visible");
  });

  it("reads the values back out of a finished message", () => {
    expect(
      translateMessage("de", "This file isn't valid UTF-8, so it was read as windows-1252. If the text below looks garbled, that guess was wrong.")
    ).toContain("als windows-1252 gelesen");
    expect(
      translateMessage("de", "Text recognition was uncertain (about 41% confident). Anything the OCR could not read will not have been found — check the image before relying on it.")
    ).toContain("etwa 41 %");
  });

  it("says so when a message is unknown", () => {
    expect(translateMessage("de", "Invalid PDF structure.")).toBeNull();
    expect(translateMessage("en", "Invalid PDF structure.")).toBe("Invalid PDF structure.");
  });
});

describe("addresses", () => {
  it("takes the language from the address", () => {
    expect(["/de/redact", "/de", "/redact", "/demo"].map(langOf)).toEqual(["de", "de", "en", "en"]);
    expect(localPath("de", "/results")).toBe("/de/results");
  });

  it("links to the same step in the other language", () => {
    expect(otherLanguage("/redact")).toEqual({ lang: "de", path: "/de/redact" });
    expect(otherLanguage("/de/results/")).toEqual({ lang: "en", path: "/results" });
    expect(otherLanguage("/redact-pdf")).toEqual({ lang: "de", path: "/de/pdf-schwaerzen" });
    expect(otherLanguage("/de/kontoauszug-schwaerzen")).toEqual({ lang: "en", path: "/redact-bank-statement" });
    expect(otherLanguage("/ai")).toBeNull();
  });
});
