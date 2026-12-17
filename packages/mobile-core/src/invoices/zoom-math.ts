/** The PDF viewer zooms between the page's own size and four times it, as on iOS. */
export const minZoom = 1;
export const maxZoom = 4;

export function clampZoom(scale: number) {
  "worklet";
  return Math.min(maxZoom, Math.max(minZoom, scale));
}

/**
 * How far a page zoomed to `scale` may move along one side of a view
 * `length` long: until its edge reaches the view's edge.
 */
export function clampShift(shift: number, scale: number, length: number) {
  "worklet";
  const limit = (length * (scale - 1)) / 2;
  if (limit <= 0) return 0;
  return Math.min(limit, Math.max(-limit, shift));
}

/** The part of the pages in view, in the pages' own points at 1×. */
export type PagesView = { top: number; height: number };

/**
 * What a view `height` tall shows of pages scrolled `scrolled` down, zoomed to
 * `scale` around its centre and shifted `shift` down (review of PR #458, 1.A).
 */
export function pagesInView(scrolled: number, scale: number, shift: number, height: number) {
  "worklet";
  return { top: scrolled + height / 2 - (height / 2 + shift) / scale, height: height / scale };
}

/**
 * The shift along one side that keeps the point under the fingers
 * (`focal`, from the view's centre) where it was while the zoom goes from
 * `startScale` (shifted by `startShift`) to `scale`.
 */
export function zoomAround(startShift: number, startScale: number, focal: number, scale: number) {
  "worklet";
  const point = (focal - startShift) / startScale;
  return focal - point * scale;
}
