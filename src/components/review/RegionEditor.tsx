import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, SquareDashedMousePointer, X } from "lucide-react";
import type { ManualRegion } from "../../types";
import { regionFromCorners } from "../../lib/pipeline/regions";
import { useI18n } from "../../hooks/useI18n";

interface RegionEditorProps {
  /** The finished pages, exactly as they are in the download. */
  pages: readonly Blob[];
  /** True for PDFs, whose pages count from 1. An image is page 0. */
  paged: boolean;
  regions: readonly ManualRegion[];
  isUpdating: boolean;
  onAdd: (region: Omit<ManualRegion, "id">) => void;
  onRemove: (id: string) => void;
}

interface Point {
  x: number;
  y: number;
}

const percent = (n: number) => `${n * 100}%`;
const boxStyle = (r: Omit<ManualRegion, "id" | "page">) => ({
  left: percent(r.x),
  top: percent(r.y),
  width: percent(r.width),
  height: percent(r.height),
});

/**
 * Cover part of a page by drawing on it.
 *
 * Everything else in the app works on text. A signature, a face, a stamp or
 * handwriting isn't text, so without this there was no way to redact one.
 */
export default function RegionEditor({
  pages,
  paged,
  regions,
  isUpdating,
  onAdd,
  onRemove,
}: RegionEditorProps) {
  const { t } = useI18n();
  const [index, setIndex] = useState(0);
  // Off by default, because a page that captures drags can't be scrolled past on
  // a phone.
  const [drawing, setDrawing] = useState(false);
  const [drag, setDrag] = useState<{ from: Point; to: Point } | null>(null);
  const [url, setUrl] = useState<string | null>(null);
  // Where the drag began. A ref, because a quick drag can end before the state
  // from its first event has rendered.
  const fromRef = useRef<Point | null>(null);
  const surfaceRef = useRef<HTMLDivElement>(null);

  const current = Math.min(index, pages.length - 1);
  const blob = pages[current];
  useEffect(() => {
    if (!blob) return;
    const next = URL.createObjectURL(blob);
    setUrl(next);
    return () => URL.revokeObjectURL(next);
  }, [blob]);

  const page = paged ? current + 1 : 0;
  const onPage = regions.filter((region) => region.page === page);
  const preview = drag && regionFromCorners(drag.from, drag.to);

  const pointAt = (event: React.PointerEvent): Point => {
    const rect = surfaceRef.current!.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) / rect.width,
      y: (event.clientY - rect.top) / rect.height,
    };
  };

  const finish = (event: React.PointerEvent) => {
    const from = fromRef.current;
    fromRef.current = null;
    setDrag(null);
    const region = from && regionFromCorners(from, pointAt(event));
    if (region) onAdd({ page, ...region });
  };

  return (
    <div className="mt-6 rounded-2xl border border-ink-700 bg-ink-900/40">
      <div className="flex flex-wrap items-center gap-3 border-b border-ink-800 px-5 py-3">
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium text-ink-100">{t("Cover anything else")}</p>
          <p className="text-xs text-ink-400">
            {t("Draw a box over a signature, a face or handwriting. This is the page as it will be downloaded.")}
          </p>
        </div>
        <button
          type="button"
          aria-pressed={drawing}
          onClick={() => setDrawing(!drawing)}
          className={`flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
            drawing
              ? "border-signal-500 bg-signal-500 text-accent-ink"
              : "border-ink-700 text-ink-200 hover:bg-ink-800"
          }`}
        >
          <SquareDashedMousePointer className="h-3.5 w-3.5" strokeWidth={2} />
          {drawing ? t("Done drawing") : t("Draw boxes")}
        </button>
      </div>

      <div className="p-4">
        <div
          ref={surfaceRef}
          onPointerDown={(event) => {
            if (!drawing || isUpdating || event.button !== 0) return;
            event.currentTarget.setPointerCapture(event.pointerId);
            const point = pointAt(event);
            fromRef.current = point;
            setDrag({ from: point, to: point });
          }}
          onPointerMove={(event) => {
            if (fromRef.current) setDrag({ from: fromRef.current, to: pointAt(event) });
          }}
          onPointerUp={finish}
          onPointerCancel={() => {
            fromRef.current = null;
            setDrag(null);
          }}
          className={`relative overflow-hidden rounded-lg border border-ink-700 bg-white select-none ${
            drawing ? "cursor-crosshair touch-none" : ""
          }`}
        >
          {url && (
            <img
              src={url}
              alt={paged ? t("Page {page} of the redacted file", { page }) : t("The redacted image")}
              draggable={false}
              className="block w-full"
            />
          )}
          {onPage.map((region) => (
            <div
              key={region.id}
              style={boxStyle(region)}
              className="absolute bg-black outline-2 outline-signal-400"
            >
              {drawing && (
                <button
                  type="button"
                  disabled={isUpdating}
                  // Otherwise pressing the button also starts a new box under it.
                  onPointerDown={(event) => event.stopPropagation()}
                  onClick={() => onRemove(region.id)}
                  aria-label={t("Remove this box")}
                  className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white p-1 text-black disabled:opacity-50"
                >
                  <X className="h-3 w-3" strokeWidth={3} />
                </button>
              )}
            </div>
          ))}
          {preview && <div style={boxStyle(preview)} className="absolute bg-black/70" />}
        </div>

        <div className="mt-3 flex items-center justify-between text-xs text-ink-400">
          <span role="status">
            {isUpdating
              ? t("Updating…")
              : regions.length === 0
                ? ""
                : regions.length === 1
                  ? t("1 box drawn")
                  : t("{n} boxes drawn", { n: regions.length })}
          </span>
          {pages.length > 1 && (
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setIndex(current - 1)}
                disabled={current === 0}
                aria-label={t("Previous page")}
                className="rounded-lg p-1.5 transition hover:bg-ink-800 hover:text-ink-50 disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" strokeWidth={2} />
              </button>
              <span>
                {t("Page {page} of {total}", { page: current + 1, total: pages.length })}
              </span>
              <button
                type="button"
                onClick={() => setIndex(current + 1)}
                disabled={current === pages.length - 1}
                aria-label={t("Next page")}
                className="rounded-lg p-1.5 transition hover:bg-ink-800 hover:text-ink-50 disabled:opacity-40"
              >
                <ChevronRight className="h-4 w-4" strokeWidth={2} />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
