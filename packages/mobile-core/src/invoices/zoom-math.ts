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
