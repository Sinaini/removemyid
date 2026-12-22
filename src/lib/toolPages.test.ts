import { describe, expect, it } from "vitest";
import { findDocumentMatches } from "@removemyid/core";
import { TOOL_PAGES, sampleParts, toolOptions, type ToolPageContent } from "./toolPages";
import { ROUTES } from "./routes";

describe.each(Object.entries(TOOL_PAGES) as [string, ToolPageContent][])("/%s", (slug, page) => {
  // The before/after picture is static, so the page doesn't have to load the
  // engine. This is what keeps it honest.
  it("shows exactly what the engine hides on this page", () => {
    const parts = sampleParts(page.sample.text);
    const found = findDocumentMatches(parts.map((p) => p.text).join(""), toolOptions(page));
    expect(found.map((m) => m.text)).toEqual(parts.filter((p) => p.hidden).map((p) => p.text));
  });

  it("is a listed page", () => {
    expect(ROUTES[`/${slug}`]).toBeDefined();
    for (const { to } of page.related) expect(ROUTES[to]).toBeDefined();
  });
});
