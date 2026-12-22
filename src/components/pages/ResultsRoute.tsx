import { Navigate, useNavigate } from "react-router-dom";
import ResultsPage from "./ResultsPage";
import type { RedactionFunnel } from "../../hooks/useRedactionFunnel";

interface ResultsRouteProps {
  funnel: RedactionFunnel;
}

export default function ResultsRoute({ funnel }: ResultsRouteProps) {
  const navigate = useNavigate();

  if (!funnel.uploadedFile) {
    return <Navigate to="/redact" replace />;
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
        navigate("/");
      }}
      onBack={() => (funnel.isProcessing ? funnel.handleCancel() : navigate("/redact"))}
      onRemoveItem={funnel.handleToggleItem}
    />
  );
}
