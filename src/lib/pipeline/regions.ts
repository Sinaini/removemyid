import type { ManualRegion } from "../../types";

export interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** The boxes drawn by hand on one page, in canvas pixels, rounded outwards. */
export function regionBoxes(
  regions: readonly ManualRegion[] | undefined,
  page: number,
  canvasWidth: number,
  canvasHeight: number
): Box[] {
  return (regions ?? [])
    .filter((region) => region.page === page)
    .map((region) => {
      const x = Math.floor(region.x * canvasWidth);
      const y = Math.floor(region.y * canvasHeight);
      return {
        x,
        y,
        width: Math.ceil((region.x + region.width) * canvasWidth) - x,
        height: Math.ceil((region.y + region.height) * canvasHeight) - y,
      };
    });
}

const MIN_SIZE = 0.004;

/**
 * The region between two corners, given as fractions of the page. Clamped to
 * the page. Null for something too small to be more than a stray click.
 */
export function regionFromCorners(
  a: { x: number; y: number },
  b: { x: number; y: number }
): Omit<ManualRegion, "id" | "page"> | null {
  const clamp = (n: number) => Math.min(1, Math.max(0, n));
  const x = clamp(Math.min(a.x, b.x));
  const y = clamp(Math.min(a.y, b.y));
  const width = clamp(Math.max(a.x, b.x)) - x;
  const height = clamp(Math.max(a.y, b.y)) - y;
  return width < MIN_SIZE || height < MIN_SIZE ? null : { x, y, width, height };
}
