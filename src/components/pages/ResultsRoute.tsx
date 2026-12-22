import { Navigate, useNavigate } from "react-router-dom";
import ResultsPage from "./ResultsPage";
import type { RedactionFunnel } from "../../hooks/useRedactionFunnel";
import { useI18n } from "../../hooks/useI18n";

interface ResultsRouteProps {
  funnel: RedactionFunnel;
}

export default function ResultsRoute({ funnel }: ResultsRouteProps) {
  const navigate = useNavigate();
  const { lang, path } = useI18n();

  if (!funnel.uploadedFile) {
    return <Navigate to={path("/redact")} replace />;
  }

  return (
    <ResultsPage
      isProcessing={funnel.isProcessing}
      isUpdating={funnel.isUpdating}
      error={funnel.processingError}
      errorDetail={funnel.processingErrorDetail}
      summary={funnel.summary}
      warnings={funnel.warnings}
      staleOutput={funnel.staleOutput}
      replacementMode={funnel.replacementMode}
      isRasterOutput={funnel.isRasterOutput}
      onReplacementModeChange={funnel.setReplacementMode}
      review={funnel.review}
      pages={funnel.pages}
      // From the result, not the filename: a box numbered for the wrong format
      // would be left out of the file without any sign of it.
      paged={funnel.review.some((section) => section.page > 0)}
      regions={funnel.regions}
      onAddRegion={funnel.handleAddRegion}
      onRemoveRegion={funnel.handleRemoveRegion}
      progress={funnel.progress}
      canPreview={funnel.canPreview}
      onCancel={funnel.handleCancel}
      manualSpans={funnel.manualSpans}
      onAddManual={funnel.handleAddManual}
      onRemoveManual={funnel.handleRemoveManual}
      onDownload={funnel.handleDownload}
      onPreview={funnel.handlePreview}
      onRetry={funnel.handleRetry}
      onStartOver={() => {
        funnel.resetFunnel();
        navigate(lang === "en" ? "/" : path("/redact"));
      }}
      onBack={() => (funnel.isProcessing ? funnel.handleCancel() : navigate(path("/redact")))}
      onRemoveItem={funnel.handleToggleItem}
    />
  );
}
