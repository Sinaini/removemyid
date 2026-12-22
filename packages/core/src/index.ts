export type * from "./types";

export {
  findAllMatches,
  findDocumentMatches,
  emptySummary,
  summarize,
  excludeMatches,
  mergeSummaries,
  redactText,
  createRedactionContext,
  REDACTED,
  type SummarizeContext,
} from "./redact";

export { matchId, type MatchSource } from "./matchId";
export { DETECTORS } from "./detectors";

export {
  CATEGORY_DEFS,
  ALL_CATEGORIES,
  GROUP_ORDER,
  GROUP_LABELS,
  CONFIGURABLE_CATEGORIES,
  categoriesInGroup,
  type CategoryDefinition,
  type CategoryGroup,
  type LiteralMode,
} from "./registry";

export { defaultRedactionOptions, isCategory } from "./options";

export {
  createPseudonymBook,
  replacementFor,
  REPLACEMENT_MODE_LABELS,
  REPLACEMENT_MODE_HINTS,
  type PseudonymBook,
} from "./pseudonym";

export {
  buildLiteralRegex,
  buildFlexibleDigitRegex,
  isPlausibleGroupedNumber,
  findLiteralMatches,
  type LiteralOptions,
} from "./literal";

export { resolveManualSpans, type ResolvedManual } from "./manual";
export { resolveOverlaps } from "./overlap";
export { execAll } from "./scan";

export {
  findEmails,
  findPhones,
  findCreditCards,
  findSSNs,
  findDates,
  findAges,
  findAccountNumbers,
  maxDigitRun,
} from "./patterns";

export {
  findIpAddresses,
  ibanMod97,
  findIbans,
  findMacAddresses,
  findUrls,
  findSecrets,
  israeliIdCheck,
  findNationalIds,
  abaCheck,
  findRoutingNumbers,
  findPassports,
  findDriversLicences,
  findPostalCodes,
} from "./identifiers";

export { findLabelledValues, hintForField, type FieldHint } from "./labels";
export { findStreetAddresses } from "./addresses";
export { findPeople, findPlaces } from "./nlp";

export {
  createVault,
  type Vault,
  type VaultConfig,
  type VaultEntry,
  type VaultSnapshot,
  type PseudonymizeResult,
  type StreamRestorer,
} from "./vault";
