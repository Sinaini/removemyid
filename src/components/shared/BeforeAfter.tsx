import { useI18n } from "../../hooks/useI18n";
import { sampleParts } from "../../lib/toolPages";

interface Sample {
  title: string;
  text: string;
  caption: string;
  placeholder?: string;
}

/** A sheet of paper, so it stays white in both themes. */
function Sheet({ label, sample, redacted }: { label: string; sample: Sample; redacted?: boolean }) {
  const { t } = useI18n();
  return (
    <figure>
      <figcaption className="text-sm font-medium text-ink-300">{label}</figcaption>
      <div className="mt-3 rounded-lg border border-ink-700 bg-white p-5 text-slate-900 sm:p-6">
        <p className="font-semibold">{sample.title}</p>
        <p className="mt-3 whitespace-pre-line text-sm leading-7">
          {sampleParts(sample.text).map(({ text, hidden }, i) => {
            if (!hidden || !redacted) return <span key={i}>{text}</span>;
            if (sample.placeholder) {
              return <span key={i} className="font-mono text-emerald-800">{sample.placeholder}</span>;
            }
            return (
              <span key={i} role="img" aria-label={t("redacted")} className="break-all bg-black text-black select-none">
                {"█".repeat(text.length)}
              </span>
            );
          })}
        </p>
      </div>
    </figure>
  );
}

export default function BeforeAfter({ sample }: { sample: Sample }) {
  const { t } = useI18n();
  return (
    <>
      <div className="grid gap-6 md:grid-cols-2">
        <Sheet label={t("Before")} sample={sample} />
        <Sheet label={t("After")} sample={sample} redacted />
      </div>
      <p className="mt-4 text-center text-sm text-ink-400">{sample.caption}</p>
    </>
  );
}
