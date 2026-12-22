import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useRedactionWorker } from "./useRedactionWorker";
import { useI18n } from "./useI18n";
import { redactTextFile } from "../lib/files/redactTextFile";
import type { Redactor } from "../lib/pipeline/fragments";
import { sniffFile } from "../lib/files/sniff";
import {
  downloadBlob,
  openBlobPreview,
  outputFilename,
  withRedactedSuffix,
  type PreviewHandle,
} from "../lib/files/download";
import { isCancellation } from "../lib/pipeline/abort";
import { ALL_CATEGORIES, defaultRedactionOptions } from "@removemyid/core";
import { trackEvent } from "../lib/analytics";
import { generateId } from "../lib/id";
import type {
  RedactionOptions,
  RedactionSummary,
  ReplacementMode,
  ManualRegion,
  ManualSpan,
  ReviewSection,
  UploadedFile,
} from "../types";

export interface RedactionProgress {
  stage: string;
  current?: number;
  total?: number;
}

interface PendingDownload {
  blob: Blob;
  filename: string;
}

/**
 * A caveat about the redaction that the user needs to see but which is not an
 * error: a page was read with OCR, an image was downscaled, right-to-left text
 * was covered a whole run at a time.
 */
export interface RedactionWarning {
  code: string;
  page?: number;
  detail?: string;
}

/** The "always hide" list as spans that apply to every page. */
function termSpans(terms: string): ManualSpan[] {
  return terms
    .split("\n")
    .map((term) => term.trim())
    .filter(Boolean)
    .map((text, i) => ({ id: `term-${i}`, page: 0, start: -1, end: -1, text, scope: "all" }));
}

export function useRedactionFunnel() {
  const navigate = useNavigate();
  const { path } = useI18n();
  const [uploadedFile, setUploadedFile] = useState<UploadedFile | null>(null);
  const [options, setOptions] = useState<RedactionOptions>(defaultRedactionOptions());
  const [isProcessing, setIsProcessing] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  const [processingError, setProcessingError] = useState<string | null>(null);
  const [processingErrorDetail, setProcessingErrorDetail] = useState<string | null>(null);
  const [summary, setSummary] = useState<RedactionSummary | null>(null);
  const [pendingDownload, setPendingDownload] = useState<PendingDownload | null>(null);
  // Mirrors excludedRef for rendering. The ref is the source of truth; this
  // exists so a change re-renders the panel.
  const [, setExcludedIds] = useState<Set<string>>(new Set());
  const [warnings, setWarnings] = useState<RedactionWarning[]>([]);
  const [staleOutput, setStaleOutput] = useState(false);
  const [replacementMode, setReplacementModeState] = useState<ReplacementMode>("redacted");
  const [pages, setPages] = useState<Blob[]>([]);
  const [regions, setRegions] = useState<ManualRegion[]>([]);
  const [review, setReview] = useState<ReviewSection[]>([]);
  const [progress, setProgress] = useState<RedactionProgress | null>(null);
  // Words to hide wherever they appear, one per line. Never stored: a saved list
  // of the names someone most wants hidden would itself be a leak.
  const [alwaysTerms, setAlwaysTerms] = useState("");
  const [manualSpans, setManualSpans] = useState<ManualSpan[]>([]);
  const { redact } = useRedactionWorker();

  // A preview URL has to outlive the click that opened it (the user is reading
  // the file in another tab), so it can't be revoked on a timer. Holding the
  // handle lets us revoke the previous one when a new preview opens and on
  // unmount — previously every Preview click leaked a blob for the session.
  const previewRef = useRef<PreviewHandle | null>(null);
  // Authoritative copies of state that is read inside async callbacks, where a
  // render-time snapshot would be stale.
  const excludedRef = useRef<Set<string>>(new Set());
  const manualRef = useRef<ManualSpan[]>([]);
  const regionsRef = useRef<ManualRegion[]>([]);
  const runIdRef = useRef(0);
  const abortRef = useRef<AbortController | null>(null);
  useEffect(() => {
    return () => {
      abortRef.current?.abort();
      previewRef.current?.revoke();
      previewRef.current = null;
    };
  }, []);

  /** Stop the current run and make sure nothing it still produces is used. */
  const stopRun = () => {
    runIdRef.current += 1;
    abortRef.current?.abort();
    abortRef.current = null;
    setIsProcessing(false);
    setIsUpdating(false);
    setProgress(null);
  };

  /** Choices that refer to positions in one file and mean nothing in another. */
  const clearFileChoices = () => {
    setExcludedIds(new Set());
    excludedRef.current = new Set();
    setManualSpans([]);
    manualRef.current = [];
    setRegions([]);
    regionsRef.current = [];
  };

  const clearFile = () => {
    stopRun();
    clearFileChoices();
    setUploadedFile(null);
  };

  const resetFunnel = () => {
    stopRun();
    clearFileChoices();
    setUploadedFile(null);
    setOptions(defaultRedactionOptions());
    setProcessingError(null);
    setProcessingErrorDetail(null);
    setSummary(null);
    setPendingDownload(null);
    setWarnings([]);
    setStaleOutput(false);
    setReplacementModeState("redacted");
    setReview([]);
    setPages([]);
    setAlwaysTerms("");
  };

  // Derived from the file itself: PDFs and images are rebuilt as flattened
  // rasters, so there is no text in the output to substitute a label or
  // pseudonym into, and no reviewable text layer to show inline.
  const fileName = uploadedFile?.file.name ?? "";
  const isRasterOutput =
    /\.(pdf|jpe?g|png|webp|gif)$/i.test(fileName) ||
    (uploadedFile?.file.type ?? "").startsWith("image/") ||
    uploadedFile?.file.type === "application/pdf";
  // A browser downloads a Word file instead of showing it.
  const canPreview = !/\.docx$/i.test(fileName);

  const handleFileSelected = (file: UploadedFile) => {
    clearFileChoices();
    setUploadedFile(file);
    trackEvent("file_selected", { file_type: file.file.type || "unknown" });
  };

  const runRedaction = async (
    file: UploadedFile,
    opts: RedactionOptions,
    excluded: Set<string>,
    silent: boolean,
    mode: ReplacementMode,
    manual: readonly ManualSpan[]
  ) => {
    // A generation token. Every state write below is gated on this run still
    // being the current one, so a slow earlier run can no longer overwrite a
    // newer result — which previously left the downloadable blob disagreeing
    // with the summary on screen.
    const runId = ++runIdRef.current;
    const isCurrent = () => runIdRef.current === runId;
    // A superseded run is stopped, not just ignored: on a long PDF it would
    // otherwise keep rendering pages alongside its replacement.
    abortRef.current?.abort();
    const abort = new AbortController();
    abortRef.current = abort;
    const onProgress = (event: RedactionProgress) => {
      if (isCurrent()) setProgress(event);
    };
    setProgress(null);

    if (silent) {
      setIsUpdating(true);
    } else {
      setIsProcessing(true);
      setSummary(null);
      setPendingDownload(null);
      setStaleOutput(false);
    }
    setProcessingError(null);
    setProcessingErrorDetail(null);

    const fileType = file.file.type || "unknown";

    try {
      const excludedIdList = Array.from(excluded);

      let result: {
        summary: RedactionSummary;
        blob: Blob;
        // Present when the output format differs from the input's (a .webp the
        // browser could only encode as PNG), so the filename can describe the
        // real bytes instead of lying about them.
        extension?: string;
        warnings?: RedactionWarning[];
        sourceText?: string;
        review?: ReviewSection[];
        pages?: Blob[];
      };

      // Dispatch on what the file actually is, not on the browser's MIME guess.
      // The old catch-all `else` decoded anything non-PDF, non-image as UTF-8
      // text, so a PDF that arrived with an empty `type` came back as a corrupt
      // ".pdf" full of mojibake.
      const sniffed = await sniffFile(file.file);
      if (sniffed.kind === "rejected") throw new Error(sniffed.detail);

      const spans = [...manual, ...termSpans(alwaysTerms)];
      const runOptions = {
        replacementMode: mode,
        manualSpans: spans,
        regions: regionsRef.current,
        signal: abort.signal,
        onProgress,
      };
      const redactInWorker: Redactor = (text, hints) =>
        redact(text, opts, excludedIdList, mode, spans, hints);

      let filename = withRedactedSuffix(file.file.name);

      if (sniffed.formatId === "pdf") {
        const { redactPdfFile } = await import("../lib/pdf/redactPdf");
        result = await redactPdfFile(file.file, opts, excluded, runOptions);
      } else if (sniffed.formatId === "image") {
        const { redactImageFile } = await import("../lib/images/redactImage");
        result = await redactImageFile(file.file, opts, excluded, runOptions);
      } else if (sniffed.formatId === "docx") {
        const { redactDocxFile } = await import("../lib/files/docx");
        result = await redactDocxFile(file.file, redactInWorker);
      } else {
        result = await redactTextFile(
          file.file,
          redactInWorker,
          sniffed.formatId,
          sniffed.mimeType
        );
      }

      if (result.extension) {
        filename = outputFilename(file.file.name, result.extension);
      }

      if (!isCurrent()) return;

      setPages(result.pages ?? []);
      setReview(
        result.review ??
          (result.sourceText === undefined
            ? []
            : [{ page: 0, source: "text", text: result.sourceText }])
      );
      setSummary(result.summary);
      setWarnings(result.warnings ?? []);
      setPendingDownload({ blob: result.blob, filename });
      setStaleOutput(false);

      if (!silent) {
        const countParams = Object.fromEntries(
          ALL_CATEGORIES.map((category) => [
            `${category}_count`,
            result.summary.counts[category],
          ])
        );
        trackEvent("redaction_completed", {
          file_type: fileType,
          total_items: result.summary.total,
          ...countParams,
        });
      }
    } catch (err) {
      if (!isCurrent() || isCancellation(err)) return;

      if (silent) {
        // Regenerating after an exclusion failed. The prior summary stays on
        // screen, but the download must be marked stale: previously the button
        // remained wired to the old blob with no indication, so the user could
        // download a file that did not match the list in front of them.
        console.error(err);
        setStaleOutput(true);
      } else {
        setProcessingError(
          err instanceof Error
            ? err.message
            : "Something went wrong while redacting that file."
        );
        // Not PII — this is a JS engine/parser error (name, message, stack),
        // shown so a failure on a device we can't remote-debug (e.g. a
        // locked-down mobile browser) can still be diagnosed from a screenshot.
        setProcessingErrorDetail(
          err instanceof Error
            ? `${err.name}: ${err.message}\n${err.stack ?? ""}`.trim()
            : String(err)
        );
        trackEvent("redaction_failed", {
          file_type: fileType,
          // The type only. Parser messages can quote the file they failed on.
          error_name: err instanceof Error ? err.name : "unknown",
        });
      }
    } finally {
      if (isCurrent()) {
        setProgress(null);
        if (silent) {
          setIsUpdating(false);
        } else {
          setIsProcessing(false);
        }
      }
    }
  };

  const handleSubmitOptions = () => {
    if (!uploadedFile) return;
    const enabledCategories = ALL_CATEGORIES.filter((category) => options[category].enabled);
    trackEvent("configure_submitted", { categories: enabledCategories.join(",") });
    setExcludedIds(new Set());
    excludedRef.current = new Set();
    navigate(path("/results"));
    void runRedaction(
      uploadedFile,
      options,
      new Set(),
      false,
      replacementMode,
      manualRef.current
    );
  };

  const handleRetry = () => {
    if (!uploadedFile) return;
    trackEvent("retry_clicked");
    // Keeps the user's choices. "Rebuild the file" used to drop everything they
    // had chosen to leave visible.
    void runRedaction(
      uploadedFile,
      options,
      excludedRef.current,
      false,
      replacementMode,
      manualRef.current
    );
  };

  const handleCancel = () => {
    trackEvent("redaction_cancelled");
    stopRun();
    navigate(path("/redact"));
  };

  /**
   * Un-redact or re-redact one occurrence.
   *
   * Replaces the old one-way "remove": the previous UI had an X that could never
   * be undone, so a mis-click meant starting the whole file over.
   */
  const handleToggleItem = (id: string) => {
    if (!uploadedFile) return;

    // Built from the ref, not from a value captured in this render. Two clicks
    // dispatched before React re-renders both used to read the same stale
    // snapshot, so the first change was silently discarded.
    const next = new Set(excludedRef.current);
    const wasExcluded = next.has(id);
    if (wasExcluded) next.delete(id);
    else next.add(id);

    excludedRef.current = next;
    setExcludedIds(next);

    const category = summary?.items.find((item) => item.id === id)?.category;
    trackEvent("review_item_toggled", {
      category: category ?? "unknown",
      to: wasExcluded ? "redacted" : "kept",
    });

    void runRedaction(
      uploadedFile,
      options,
      next,
      true,
      replacementMode,
      manualRef.current
    );
  };

  /**
   * Redact something the detectors missed. This is the gap the review screen
   * exists to close: previously, if detection missed a value there was no way
   * for the user to remove it at all.
   */
  const handleAddManual = (span: Omit<ManualSpan, "id">) => {
    if (!uploadedFile || !span.text.trim()) return;

    const next = [...manualRef.current, { ...span, id: generateId() }];
    manualRef.current = next;
    setManualSpans(next);

    trackEvent("manual_redaction_added", { scope: span.scope });
    void runRedaction(
      uploadedFile,
      options,
      excludedRef.current,
      true,
      replacementMode,
      next
    );
  };

  const updateRegions = (next: ManualRegion[]) => {
    if (!uploadedFile) return;
    regionsRef.current = next;
    setRegions(next);
    void runRedaction(
      uploadedFile,
      options,
      excludedRef.current,
      true,
      replacementMode,
      manualRef.current
    );
  };

  const handleAddRegion = (region: Omit<ManualRegion, "id">) => {
    trackEvent("manual_region_added");
    updateRegions([...regionsRef.current, { ...region, id: generateId() }]);
  };

  const handleRemoveRegion = (id: string) =>
    updateRegions(regionsRef.current.filter((region) => region.id !== id));

  /** Undo a manual redaction by deleting the span, not by excluding its match. */
  const handleRemoveManual = (id: string) => {
    if (!uploadedFile) return;
    const next = manualRef.current.filter((span) => span.id !== id);
    manualRef.current = next;
    setManualSpans(next);
    void runRedaction(
      uploadedFile,
      options,
      excludedRef.current,
      true,
      replacementMode,
      next
    );
  };

  /**
   * Changing how values are rendered re-runs the redaction silently: the summary
   * stays on screen while the file is rebuilt, so the picker feels immediate.
   */
  const setReplacementMode = (mode: ReplacementMode) => {
    if (mode === replacementMode) return;
    setReplacementModeState(mode);
    trackEvent("replacement_mode_changed", { mode });
    if (!uploadedFile || !summary) return;
    void runRedaction(
      uploadedFile,
      options,
      excludedRef.current,
      true,
      mode,
      manualRef.current
    );
  };

  const handleDownload = () => {
    if (!pendingDownload) return;
    trackEvent("download_clicked", { file_type: uploadedFile?.file.type || "unknown" });
    downloadBlob(pendingDownload.blob, pendingDownload.filename);
  };

  const handlePreview = () => {
    if (!pendingDownload) return;
    trackEvent("preview_clicked");
    previewRef.current?.revoke();
    previewRef.current = openBlobPreview(pendingDownload.blob);
  };

  return {
    uploadedFile,
    options,
    setOptions,
    isProcessing,
    isUpdating,
    processingError,
    processingErrorDetail,
    summary,
    warnings,
    staleOutput,
    replacementMode,
    setReplacementMode,
    isRasterOutput,
    review,
    pages,
    regions,
    handleAddRegion,
    handleRemoveRegion,
    progress,
    canPreview,
    alwaysTerms,
    setAlwaysTerms,
    handleCancel,
    manualSpans,
    handleToggleItem,
    handleAddManual,
    handleRemoveManual,
    clearFile,
    resetFunnel,
    handleFileSelected,
    handleSubmitOptions,
    handleRetry,
    handleDownload,
    handlePreview,
  };
}

export type RedactionFunnel = ReturnType<typeof useRedactionFunnel>;
