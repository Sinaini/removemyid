import { useCallback, useState } from "react";
import { useDropzone, type FileRejection } from "react-dropzone";
import { AlertCircle, Upload } from "lucide-react";
import type { UploadedFile } from "../../types";
import { trackEvent } from "../../lib/analytics";
import { generateId } from "../../lib/id";
import { useI18n } from "../../hooks/useI18n";

const MAX_FILE_SIZE_BYTES = 25 * 1024 * 1024; // 25MB

interface FileDropzoneProps {
  label?: string;
  /** Called once with a file of a supported type and size. Pass a stable function. */
  onFile: (file: UploadedFile) => void;
}

export default function FileDropzone({ label, onFile }: FileDropzoneProps) {
  const { t } = useI18n();
  const [error, setError] = useState<string | null>(null);

  const onDrop = useCallback(
    (acceptedFiles: File[], fileRejections: FileRejection[]) => {
      if (fileRejections.length > 0) {
        const reason = fileRejections[0].errors[0];
        trackEvent("file_rejected", { reason: reason.code });
        setError(
          reason.code === "file-too-large"
            ? t("That file is larger than 25 MB. Try a smaller file.")
            : t("Unsupported file type. Please upload a text, CSV, JSON, Markdown, HTML, PDF, Word (.docx), or image file.")
        );
        return;
      }

      const file = acceptedFiles[0];
      if (file) {
        setError(null);
        onFile({ file, id: generateId() });
      }
    },
    [onFile, t]
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    multiple: false,
    maxSize: MAX_FILE_SIZE_BYTES,
    // Extensions carry the real filtering here. Browsers report inconsistent
    // MIME types for these (Excel calls a .csv "application/vnd.ms-excel",
    // drag-and-drop often supplies nothing at all), and the actual format is
    // determined from the file's own bytes after upload — see lib/files/sniff.ts.
    accept: {
      "text/plain": [".txt", ".text", ".log"],
      "text/csv": [".csv", ".tsv"],
      "application/json": [".json"],
      "text/markdown": [".md", ".markdown"],
      "text/html": [".html", ".htm"],
      "application/pdf": [".pdf"],
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document": [".docx"],
      "image/jpeg": [".jpg", ".jpeg"],
      "image/png": [".png"],
      "image/webp": [".webp"],
    },
  });

  return (
    <>
      <div
        {...getRootProps()}
        className={`group flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-14 text-center transition ${
          isDragActive
            ? "border-signal-400 bg-signal-400/5"
            : "border-ink-700 bg-ink-900/50 hover:border-ink-600 hover:bg-ink-900"
        }`}
      >
        <input {...getInputProps()} />
        <div
          className={`mb-4 flex h-14 w-14 items-center justify-center rounded-full transition ${
            isDragActive
              ? "bg-signal-400/15 text-signal-400"
              : "bg-ink-800 text-ink-300 group-hover:text-signal-400"
          }`}
        >
          <Upload className="h-6 w-6" strokeWidth={2} />
        </div>
        <p className="text-base font-medium text-ink-50">
          {isDragActive
            ? t("Drop your file here")
            : (label ?? t("Drag & drop a file, or click to browse"))}
        </p>
        <p className="mt-1 text-sm text-ink-400">
          {t("Supports .txt, .csv, .json, .md, .html, .pdf, .docx, .jpg, .png and .webp — up to 25 MB")}
        </p>
      </div>

      {error && (
        <div className="mt-3 flex items-center gap-2 text-sm text-red-400">
          <AlertCircle className="h-4 w-4 shrink-0" strokeWidth={2} />
          <span>{error}</span>
        </div>
      )}
    </>
  );
}
