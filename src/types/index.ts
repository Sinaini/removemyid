export type SupportedFileType =
  | "text/plain"
  | "text/csv"
  | "application/pdf"
  | "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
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
  PIIMatch,
  RedactionOptions,
  RedactionResult,
  ReplacementMode,
} from "@removemyid/core";

/** A box the user drew on a page. Coordinates are fractions of the page size. */
export interface ManualRegion {
  id: string;
  /** 0 for an image, otherwise the 1-based page. */
  page: number;
  x: number;
  y: number;
  width: number;
  height: number;
}

/** One stretch of text the detectors read, shown on the review screen. */
export interface ReviewSection {
  /** 0 for unpaged formats, otherwise the 1-based page. */
  page: number;
  source: "text" | "ocr";
  text: string;
}

export interface RedactionRequest {
  requestId: string;
  text: string;
  options?: RedactionOptions;
  excludedIds?: string[];
  replacementMode?: ReplacementMode;
  manualSpans?: ManualSpan[];
  hints?: PIIMatch[];
}

export type RedactionResponse =
  | { requestId: string; ok: true; result: RedactionResult }
  | { requestId: string; ok: false; error: string };
