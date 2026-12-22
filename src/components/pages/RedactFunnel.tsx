import { useNavigate } from "react-router-dom";
import UploadPage from "./UploadPage";
import ConfigurePage from "./ConfigurePage";
import type { RedactionFunnel } from "../../hooks/useRedactionFunnel";
import { useI18n } from "../../hooks/useI18n";

interface RedactFunnelProps {
  funnel: RedactionFunnel;
}

export default function RedactFunnel({ funnel }: RedactFunnelProps) {
  const navigate = useNavigate();
  const { lang } = useI18n();
  const { uploadedFile, options, setOptions, clearFile, handleFileSelected, handleSubmitOptions, alwaysTerms, setAlwaysTerms } =
    funnel;

  if (!uploadedFile) {
    return (
      <UploadPage
        // There is no German home page yet.
        onBack={lang === "en" ? () => navigate("/") : undefined}
        onContinue={handleFileSelected}
      />
    );
  }

  return (
    <ConfigurePage
      filename={uploadedFile.file.name}
      options={options}
      onOptionsChange={setOptions}
      alwaysTerms={alwaysTerms}
      onAlwaysTermsChange={setAlwaysTerms}
      onBack={clearFile}
      onSubmit={handleSubmitOptions}
    />
  );
}
