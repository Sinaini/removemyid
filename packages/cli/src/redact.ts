import {
  ALL_CATEGORIES,
  createVault,
  defaultRedactionOptions,
  findLiteralMatches,
  redactText,
  type PIICategory,
  type RedactionOptions,
  type ReplacementMode,
} from "@removemyid/core";

/** Shared by the CLI and the MCP server. */

export interface RedactConfig {
  mode?: ReplacementMode;
  only?: string[];
  skip?: string[];
  alwaysRedact?: string[];
  neverRedact?: string[];
}

const isCategory = (c: string): c is PIICategory => (ALL_CATEGORIES as string[]).includes(c);

export function buildOptions(only: string[] = [], skip: string[] = []): RedactionOptions {
  const options = defaultRedactionOptions();
  if (only.length) {
    for (const c of ALL_CATEGORIES) options[c].enabled = c === "manual";
    for (const c of only) if (isCategory(c)) options[c].enabled = true;
  }
  for (const c of skip) if (isCategory(c)) options[c].enabled = false;
  return options;
}

export interface OneShotResult {
  text: string;
  counts: Partial<Record<PIICategory, number>>;
  total: number;
}

/**
 * One-shot redaction with no memory: the right tool when the output is the
 * end product. `alwaysRedact`/`neverRedact` are applied on top of the
 * detectors so the CLI and the proxy agree on what those lists mean.
 */
export function redactOnce(input: string, config: RedactConfig = {}): OneShotResult {
  const mode = config.mode ?? "pseudonym";
  const options = buildOptions(config.only, config.skip);
  const never = new Set((config.neverRedact ?? []).map((t) => t.trim().toLowerCase()).filter(Boolean));

  if (mode === "pseudonym") {
    const vault = createVault({ options, alwaysRedact: config.alwaysRedact, neverRedact: config.neverRedact });
    const { text, replaced } = vault.pseudonymize(input);
    return { text, ...tally(replaced.map((r) => r.category)) };
  }

  // `redactText` has no allow/deny lists, so apply them by hand: neverRedact
  // terms are excluded by id, alwaysRedact terms are added as manual spans.
  const manualSpans = (config.alwaysRedact ?? []).flatMap((term, i) =>
    findLiteralMatches(input, term, "manual").map((m, j) => ({
      id: `always-${i}-${j}`,
      page: 0,
      start: m.start,
      end: m.end,
      text: m.text,
      scope: "occurrence" as const,
    }))
  );
  const first = redactText(input, options, undefined, mode, manualSpans);
  const excluded = new Set(
    first.summary.items.filter((it) => it.category !== "manual" && never.has(it.text.trim().toLowerCase())).map((it) => it.id)
  );
  const result = excluded.size ? redactText(input, options, excluded, mode, manualSpans) : first;
  return { text: result.redactedText, ...tally(result.matches.map((m) => m.category)) };
}

export function detect(input: string, config: RedactConfig = {}) {
  const vault = createVault({
    options: buildOptions(config.only, config.skip),
    alwaysRedact: config.alwaysRedact,
    neverRedact: config.neverRedact,
  });
  return vault.pseudonymize(input).replaced.map(({ category, original, start, end }) => ({
    category,
    text: original,
    start,
    end,
  }));
}

function tally(categories: PIICategory[]) {
  const counts: Partial<Record<PIICategory, number>> = {};
  for (const c of categories) counts[c] = (counts[c] ?? 0) + 1;
  return { counts, total: categories.length };
}
