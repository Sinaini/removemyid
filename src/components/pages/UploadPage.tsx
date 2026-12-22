import { useState } from "react";
import { ArrowRight, File as FileIcon, X } from "lucide-react";
import type { UploadedFile } from "../../types";
import StepLayout from "../layout/StepLayout";
import FileDropzone from "../shared/FileDropzone";

interface UploadPageProps {
  onBack: () => void;
  onContinue: (file: UploadedFile) => void;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function UploadPage({ onBack, onContinue }: UploadPageProps) {
  const [uploadedFile, setUploadedFile] = useState<UploadedFile | null>(null);

  return (
    <StepLayout
      step={1}
      title="Upload your file"
      description="Choose the file you'd like to redact. It never leaves this browser tab."
      onBack={onBack}
    >
      {!uploadedFile ? (
        <FileDropzone onFile={setUploadedFile} />
      ) : (
        <div className="rounded-2xl border border-ink-700 bg-ink-900/50 px-6 py-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3 overflow-hidden">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-signal-400/15 text-signal-400">
                <FileIcon className="h-5 w-5" strokeWidth={2} />
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-ink-50">
                  {uploadedFile.file.name}
                </p>
                <p className="text-xs text-ink-400">
                  {formatBytes(uploadedFile.file.size)}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setUploadedFile(null)}
              className="shrink-0 rounded-lg p-2 text-ink-400 transition hover:bg-ink-800 hover:text-ink-50"
              aria-label="Remove file"
            >
              <X className="h-5 w-5" strokeWidth={2} />
            </button>
          </div>

          <button
            type="button"
            onClick={() => onContinue(uploadedFile)}
            className="mt-4 flex w-full items-center justify-center gap-2 rounded-lg bg-signal-500 px-4 py-2.5 text-sm font-medium text-accent-ink transition hover:bg-signal-400 active:scale-[0.98]"
          >
            Continue
            <ArrowRight className="h-4 w-4" strokeWidth={2} />
          </button>
        </div>
      )}
    </StepLayout>
  );
}
