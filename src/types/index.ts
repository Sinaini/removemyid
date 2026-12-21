export type SupportedFileType =
  | "text/plain"
  | "text/csv"
  | "application/pdf"
  | "image/jpeg"
  | "image/png"
  | "image/webp";

export type UploadStatus = "idle" | "accepted" | "rejected";

export interface UploadedFile {
  file: File;
  id: string;
}

export type {
  PIICategory,
  ManualSpan,
  PIIMatch,
  RedactedItem,
  ReplacementMode,
  RedactionSummary,
  RedactionResult,
  CategoryOption,
  RedactionOptions,
} from "@removemyid/core";
import type {
  ManualSpan,
  RedactionOptions,
  RedactionResult,
  ReplacementMode,
} from "@removemyid/core";

export interface RedactionRequest {
  requestId: string;
  text: string;
  options?: RedactionOptions;
  excludedIds?: string[];
  replacementMode?: ReplacementMode;
  manualSpans?: ManualSpan[];
}

export type RedactionResponse =
  | { requestId: string; ok: true; result: RedactionResult }
  | { requestId: string; ok: false; error: string };
