import { describe, expect, it } from "vitest";
import { findDocumentMatches } from "@removemyid/core";
import { GUIDES, type Guide } from "./guides";
import { sampleParts, toolOptions } from "./toolPages";
import { ROUTES } from "./routes";

describe.each(Object.entries(GUIDES) as [string, Guide][])("/guides/%s", (slug, guide) => {
  it("shows exactly what the engine hides", () => {
    const parts = sampleParts(guide.sample.text);
    const found = findDocumentMatches(parts.map((p) => p.text).join(""), toolOptions({}));
    expect(found.map((m) => m.text)).toEqual(parts.filter((p) => p.hidden).map((p) => p.text));
  });

  it("is a listed page and links to listed pages", () => {
    expect(ROUTES[`/guides/${slug}`]).toBeDefined();
    for (const { to } of guide.related) expect(ROUTES[to]).toBeDefined();
  });
});
