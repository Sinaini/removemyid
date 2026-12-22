import type { PIIMatch } from "./types";

/**
 * Where a match's offsets are measured. A scanned-looking PDF page is now read
 * from its text layer *and* by OCR, and those are two independent coordinate
 * spaces — without this discriminator, offset 120 in the text layer and offset
 * 120 in the OCR output would produce the same id and the user excluding one
 * would silently un-redact the other.
 */
export type MatchSource = "text" | "ocr";

// Identifies a specific match occurrence so a user can remove one instance
// from the results list without affecting identical text found elsewhere.
// `page` distinguishes PDF pages, whose start/end offsets are page-local
// text positions and would otherwise collide across pages.
export function matchId(
  match: Pick<PIIMatch, "category" | "start" | "end">,
  page?: number,
  source: MatchSource = "text"
): string {
  return `${page ?? "t"}:${source}:${match.category}:${match.start}:${match.end}`;
}
