import { Link } from "react-router-dom";
import { AlertCircle, Bot, Loader2, Star } from "lucide-react";
import type { ManualRegion, ManualSpan, RedactionSummary, ReplacementMode, ReviewSection } from "../../types";
import StepLayout from "../layout/StepLayout";
import RedactionSummaryPanel from "../landing/RedactionSummaryPanel";
import FeedbackButton from "../shared/FeedbackButton";
import ShareButton from "../shared/ShareButton";
import WarningPanel from "../shared/WarningPanel";
import ReplacementModePicker from "../shared/ReplacementModePicker";
import ReviewPanel from "../review/ReviewPanel";
import RegionEditor from "../review/RegionEditor";
import { trackEvent } from "../../lib/analytics";
import { useI18n } from "../../hooks/useI18n";
import type { RedactionProgress, RedactionWarning } from "../../hooks/useRedactionFunnel";

interface ResultsPageProps {
  isProcessing: boolean;
  isUpdating: boolean;
  error: string | null;
  errorDetail: string | null;
  summary: RedactionSummary | null;
  warnings: readonly RedactionWarning[];
  staleOutput: boolean;
  replacementMode: ReplacementMode;
  isRasterOutput: boolean;
  onReplacementModeChange: (mode: ReplacementMode) => void;
  review: readonly ReviewSection[];
  /** Finished pages, for formats that are flattened to images. */
  pages: readonly Blob[];
  paged: boolean;
  regions: readonly ManualRegion[];
  onAddRegion: (region: Omit<ManualRegion, "id">) => void;
  onRemoveRegion: (id: string) => void;
  progress: RedactionProgress | null;
  canPreview: boolean;
  onCancel: () => void;
  manualSpans: readonly ManualSpan[];
  onAddManual: (span: Omit<ManualSpan, "id">) => void;
  onRemoveManual: (id: string) => void;
  onDownload: () => void;
  onPreview: () => void;
  onRetry: () => void;
  onStartOver: () => void;
  onBack: () => void;
  onRemoveItem: (id: string) => void;
}

export default function ResultsPage({
  isProcessing,
  isUpdating,
  error,
  errorDetail,
  summary,
  warnings,
  staleOutput,
  replacementMode,
  isRasterOutput,
  onReplacementModeChange,
  review,
  pages,
  paged,
  regions,
  onAddRegion,
  onRemoveRegion,
  progress,
  canPreview,
  onCancel,
  manualSpans,
  onAddManual,
  onRemoveManual,
  onDownload,
  onPreview,
  onRetry,
  onStartOver,
  onBack,
  onRemoveItem,
}: ResultsPageProps) {
  const { t, tMessage } = useI18n();
  return (
    <StepLayout step={3} title={t("Results")} onBack={onBack}>
      {isProcessing && (
        <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-ink-800 bg-ink-900/40 px-6 py-16 text-center">
          <Loader2 className="h-6 w-6 animate-spin text-signal-400" strokeWidth={2} />
          <p role="status" className="text-sm text-ink-300">
            {progress ? tMessage(progress.stage) : t("Redacting your file")}
            {progress?.total && progress.total > 1
              ? ` ${t("({current} of {total})", { current: progress.current ?? 1, total: progress.total })}`
              : "…"}
          </p>
          {progress?.total && progress.total > 1 && (
            <progress
              value={(progress.current ?? 1) - 1}
              max={progress.total}
              aria-label={t("Pages finished")}
              className="h-1.5 w-48 accent-signal-500"
            />
          )}
          <button
            type="button"
            onClick={onCancel}
            className="mt-2 rounded-lg border border-ink-700 px-4 py-2 text-sm font-medium text-ink-300 transition hover:bg-ink-800 hover:text-ink-50"
          >
            {t("Cancel")}
          </button>
        </div>
      )}

      {!isProcessing && error && (
        <div className="rounded-2xl border border-red-900/50 bg-red-950/20 px-6 py-8 text-center">
          <AlertCircle className="mx-auto h-6 w-6 text-red-400" strokeWidth={2} />
          <p className="mt-3 text-sm text-red-300">
            {tMessage(error, "Something went wrong while redacting that file.")}
          </p>
          {errorDetail && (
            <details className="mt-3 text-left">
              <summary className="cursor-pointer text-xs text-ink-400 hover:text-ink-300">
                {t("Technical details (tap to expand, useful if reporting this)")}
              </summary>
              <pre className="mt-2 max-h-48 overflow-auto whitespace-pre-wrap break-words rounded-lg bg-ink-950/60 p-3 text-left text-xs text-ink-400">
                {errorDetail}
              </pre>
            </details>
          )}
          <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:justify-center">
            <button
              type="button"
              onClick={onRetry}
              className="rounded-lg bg-signal-500 px-4 py-2 text-sm font-medium text-accent-ink transition hover:bg-signal-400 active:scale-[0.98]"
            >
              {t("Try again")}
            </button>
            <button
              type="button"
              onClick={onStartOver}
              className="rounded-lg border border-ink-700 px-4 py-2 text-sm font-medium text-ink-300 transition hover:bg-ink-800 hover:text-ink-50"
            >
              {t("Start over")}
            </button>
          </div>
        </div>
      )}

      {!isProcessing && !error && summary && (
        <>
          <RedactionSummaryPanel
            summary={summary}
            isUpdating={isUpdating}
            staleOutput={staleOutput}
            canPreview={canPreview}
            onDownload={onDownload}
            onPreview={onPreview}
            onReset={onStartOver}
            onRemoveItem={onRemoveItem}
            onRetry={onRetry}
          />

          {review.some((section) => section.text.trim()) && (
            <ReviewPanel
              sections={review}
              summary={summary}
              manualSpans={manualSpans}
              isUpdating={isUpdating}
              onToggleItem={onRemoveItem}
              onAddManual={onAddManual}
              onRemoveManual={onRemoveManual}
            />
          )}

          {pages.length > 0 && (
            <RegionEditor
              pages={pages}
              paged={paged}
              regions={regions}
              isUpdating={isUpdating}
              onAdd={onAddRegion}
              onRemove={onRemoveRegion}
            />
          )}

          <ReplacementModePicker
            mode={replacementMode}
            onChange={onReplacementModeChange}
            isRasterOutput={isRasterOutput}
            disabled={isUpdating}
            summary={summary}
          />

          <WarningPanel warnings={warnings} />

          <div className="mt-6 flex items-center gap-3 rounded-2xl border border-ink-800 bg-ink-900/40 px-5 py-4">
            <Bot className="h-5 w-5 shrink-0 text-signal-400" strokeWidth={2} />
            <p className="text-sm text-ink-300">
              {t("Taking this file to ChatGPT, Claude or Gemini? What you type around it can name people too.")}{" "}
              <Link
                to="/ai"
                onClick={() => trackEvent("ai_tools_clicked", { location: "results" })}
                className="font-medium text-signal-400 underline underline-offset-2 transition hover:text-signal-300"
              >
                {t("Hide names in your chats")}
              </Link>
            </p>
          </div>

          <div className="mt-6 flex items-center gap-3 rounded-2xl border border-signal-400/20 bg-signal-400/5 px-5 py-4">
            <Star className="h-5 w-5 shrink-0 text-signal-400" strokeWidth={2} />
            <p className="text-sm text-ink-300">
              {t("Enjoying RemoveMyID?")}{" "}
              <a
                href="https://github.com/Sinaini/removemyid"
                target="_blank"
                rel="noreferrer"
                onClick={() => trackEvent("github_link_clicked", { location: "results_banner" })}
                className="font-medium text-signal-400 underline underline-offset-2 transition hover:text-signal-300"
              >
                {t("Give us a star on GitHub")}
              </a>{" "}
              {t("— it helps other people find the project.")}
            </p>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <ShareButton />
            <FeedbackButton source="results" />
          </div>
        </>
      )}
    </StepLayout>
  );
}
