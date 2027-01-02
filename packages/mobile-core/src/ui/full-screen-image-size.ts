import { spacing } from "./tokens";

/** The phone column a framed picture keeps on a tablet. */
export const columnWidth = 480;
/** Her photo between the centred title and the page's end. */
export const photoWidth = 320;
export const photoTop = 22;
export const noteTop = 8;
export const leadTop = 12;
export const titleTop = 14;
/** Around the centred QR, inside its white card. */
export const qrPadding = 20;
/** Shorter than this the page scrolls, as a phone's does. */
const leastHeight = 240;
/** What stands over and under the picture besides its note: the page's own
 * padding, the card's padding and lines, and the gap over the note. */
export const framedAround = 5 * spacing.lg + 2;
export const centredAround = photoTop + noteTop + spacing.lg;
/** C10v: 236 wide, so a phone screenshot shows whole over its note. */
export const tallWidth = 236;

/**
 * 5-14: on a tablet held sideways a receipt pushed its note under the button,
 * so it narrows until both fit. Null where it already fits, and where fitting
 * it would take more than a quarter of its width: there the page scrolls.
 */
export function widthOverNote({
  around,
  aspectRatio,
  column,
  noteHeight,
  page,
  tall,
}: {
  around: number;
  aspectRatio: number;
  column: number;
  noteHeight: number;
  page: { height: number; width: number };
  tall: boolean;
}): number | null {
  if (page.height === 0 || noteHeight === 0) return null;
  const drawn = tall ? tallWidth : column;
  const fits = (page.height - around - noteHeight) * aspectRatio;
  return fits < drawn && fits >= drawn * 0.75 ? fits : null;
}

/** STB-011: the picture as large as its room allows, whole; the room itself until its proportions are known. */
export function sizeInRoom({
  height,
  ratio,
  width,
}: {
  height: number;
  ratio: number | null;
  width: number;
}): { height: number; width: number } | null {
  if (height < leastHeight || width <= 0) return null;
  if (ratio === null) return { height, width };
  const drawn = Math.min(width, height * ratio);
  return { height: drawn / ratio, width: drawn };
}
