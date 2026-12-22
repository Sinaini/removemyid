import { hintForField, matchId, REDACTED } from "@removemyid/core";
import type { PIIMatch, RedactionResult } from "../../types";
import { viewRangeToSource, type TextView } from "./offsetMap";

// Shared by every structured text format (CSV, JSON, HTML, DOCX): the file is a
// list of text fragments, detection runs over a flat view of them, and each
// match is then cut out of the fragments it covers. Fragments nothing matched
// are never touched, so the rest of the file survives byte for byte.

/** Runs detection on a string. Supplied by the caller so it can go via the worker. */
export type Redactor = (text: string, hints?: PIIMatch[]) => Promise<RedactionResult>;

interface Cut {
  start: number;
  end: number;
  with: string;
}

/**
 * New values for the fragments that changed, keyed by fragment index.
 *
 * `repeat` decides what happens when one match covers several fragments. CSV
 * cells are separate values, so each gets the replacement. A name split across
 * two formatting runs of a Word document is one value, so only the first does.
 */
export function rewriteFragments(
  view: TextView,
  values: readonly string[],
  { matches, summary }: Pick<RedactionResult, "matches" | "summary">,
  repeat: boolean
): Map<number, string> {
  // Replacements come from the summary, so the panel and the file cannot
  // disagree. Kept items are listed there but are not in `matches`.
  const replacements = new Map(summary.items.map((item) => [item.id, item.replacement]));
  const cuts = new Map<number, Cut[]>();

  for (const match of matches) {
    const replacement = replacements.get(matchId(match)) ?? REDACTED;
    viewRangeToSource(view, match.start, match.end).forEach((span, i) => {
      const list = cuts.get(span.ref) ?? [];
      list.push({
        start: span.fragStart,
        end: span.fragEnd,
        with: i === 0 || repeat ? replacement : "",
      });
      cuts.set(span.ref, list);
    });
  }

  const changed = new Map<number, string>();
  for (const [ref, list] of cuts) {
    // Matches never overlap, so right to left keeps earlier offsets valid.
    let value = values[ref];
    for (const cut of list.sort((a, b) => b.start - a.start)) {
      value = value.slice(0, cut.start) + cut.with + value.slice(cut.end);
    }
    changed.set(ref, value);
  }
  return changed;
}

/** One value and the column header or object key that names it. */
export interface NamedField {
  name: string;
  value: string;
  /** Offset of the value in the view text. */
  start: number;
  /** Fields of the same row or object. Used to pair up first and last names. */
  group: number;
}

const EMPTY_VALUE = /^(?:n\/?a|none|null|nil|unknown|undefined|yes|no|true|false|[^\p{L}\p{N}]*)$/iu;

/**
 * Matches implied by field names. "Xiomara" in a "First name" column is a name
 * whatever the NLP model thinks of it.
 */
export function hintsFromFields(fields: readonly NamedField[], viewText: string): PIIMatch[] {
  const known = fields.map((field) => ({ field, hint: hintForField(field.name) }));
  // A lone "name" column is as likely to be products as people.
  const isPersonal = known.some(({ hint }) => hint && !hint.ambiguous);
  const hints: PIIMatch[] = [];
  let previous: { group: number; part: string; match: PIIMatch } | null = null;

  for (const { field, hint } of known) {
    if (!hint || (hint.ambiguous && !isPersonal) || EMPTY_VALUE.test(field.value.trim())) continue;
    const match: PIIMatch = {
      category: hint.category,
      start: field.start,
      end: field.start + field.value.length,
      text: field.value,
    };
    // "Dana" next to "Levi" is one person, so both halves share a pseudonym.
    // Only when nothing but a separator is between them in the view.
    if (
      hint.part &&
      previous?.group === field.group &&
      previous.part !== hint.part &&
      !viewText.slice(previous.match.end, match.start).trim()
    ) {
      previous.match.end = match.end;
      previous.match.text = viewText.slice(previous.match.start, match.end);
      previous = null;
      continue;
    }
    hints.push(match);
    previous = hint.part ? { group: field.group, part: hint.part, match } : null;
  }
  return hints;
}
