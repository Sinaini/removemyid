import type { PIIMatch } from "./types";

// Clock times and sensor readings look like dates and phone numbers to the
// detectors: "2026-12-22 12:15:06.536123" came out as
// "[DATE_1][PHONE_1]:15:[PHONE_2]", so the model no longer knew the time.
// Used where prompts are machine-written. Not for documents, where the date
// of an appointment is personal.

const TIMESTAMP =
  /(?<![\d:.])(?:\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?|\d{2}:\d{2}:\d{2}(?:\.\d+)?)(?:\s?Z|\s?[+-]\d{2}:?\d{2}(?!\d))?(?![\d:])/g;

/**
 * A reading such as `1234.5678`. Left out on purpose, so they stay hidden:
 *  - values up to 180, which can be the home's coordinates,
 *  - a leading zero (`054.1234567`) and `555.2671`, which are phone formats.
 */
const READING = /(?<![\d.\-+])-?([1-9]\d{2,5})\.(\d+)(?![\d.\-])/g;

const AFFECTED = new Set(["date", "phone", "postalCode"]);
const MIN_PHONE_DIGITS = 7;

function machineSpans(text: string): Array<{ start: number; end: number }> {
  const spans = [...text.matchAll(TIMESTAMP)].map((m) => ({ start: m.index, end: m.index + m[0].length }));
  for (const m of text.matchAll(READING)) {
    if (Number(m[1]) <= 180 || (m[1].length === 3 && (m[2].length === 4 || m[2].length === 7))) continue;
    spans.push({ start: m.index, end: m.index + m[0].length });
  }
  return spans.sort((a, b) => a.start - b.start);
}

/**
 * Drop date and phone matches made of timestamps and readings. A match that
 * runs past one ("12:15:06 0521234567") keeps the part that is still a number
 * long enough to be a phone.
 */
export function withoutMachineValues(matches: readonly PIIMatch[], text: string): PIIMatch[] {
  const spans = machineSpans(text);
  if (spans.length === 0) return [...matches];
  return matches.flatMap((match) => {
    const inside = AFFECTED.has(match.category)
      ? spans.filter((s) => s.start < match.end && match.start < s.end)
      : [];
    if (inside.length === 0) return [match];
    const pieces: PIIMatch[] = [];
    const keep = (start: number, end: number) => {
      const piece = text.slice(start, end);
      if (piece.replace(/\D/g, "").length >= MIN_PHONE_DIGITS) pieces.push({ ...match, start, end, text: piece });
    };
    let cursor = match.start;
    for (const span of inside) {
      if (span.start > cursor) keep(cursor, span.start);
      cursor = Math.max(cursor, span.end);
    }
    if (cursor < match.end) keep(cursor, match.end);
    return pieces;
  });
}
