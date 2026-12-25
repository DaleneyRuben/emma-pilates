import { textMeasures, type TextVariant } from "@pilates/mobile-core";

type Window = {
  fontScale: number;
  height: number;
  insetBottom: number;
  insetTop: number;
  width: number;
};

/**
 * The drawing's own measures, in the points of its 390 pt sheet: what stands
 * over the layer, the whole height, whose foot the layer covers, and each
 * file's left edge and width. `phone` ends at the sheet's two edges; `wide`
 * has her whole figure.
 */
const drawn = {
  height: 366,
  phone: { left: 0, width: 390 },
  seen: 322,
  wide: { left: -164, width: 650 },
} as const;
/** Text grows to 1.3 at most, and the title to 1.1. */
const textCap = 1.3;
export const titleCap = 1.1;
/** Under this the figure stops shrinking and the page scrolls. */
const smallestScale = 0.45;

type Sheet = {
  /** The least room between the rows and the button. */
  buttonGap: number;
  foot: number;
  /** The least air between the words and the drawing. */
  gap: number;
  padding: number;
  /** The drawing against the 390 pt sheet, where there is height for it. */
  scale: number;
  size: "stage" | "tall";
  title: TextVariant;
  titleHeight: number;
  titleTop: number;
};

function sheetFor({ fontScale, height, width }: Window, wide: boolean): Sheet {
  if (wide) {
    const lying = width > height;
    return {
      buttonGap: lying ? 31 : 51,
      foot: lying ? 22 : 42,
      gap: lying ? 16 : 40,
      padding: 24,
      scale: lying ? Math.min(1.24, (width * 1.24) / 1194) : width / 596,
      size: "tall",
      title: "momento-tableta",
      titleHeight: textMeasures("momento-tableta").lineHeight * (lying ? 1 : 2),
      titleTop: lying ? 38 : 96,
    };
  }
  const narrow = width < 360;
  const short = narrow || height < 740;
  const largeType = fontScale > 1.2;
  return {
    buttonGap: short ? 9 : 43,
    foot: short ? 14 : 42,
    gap: 8,
    padding: short ? 10 : 16,
    scale: width / 390,
    size: "stage",
    title: narrow ? "titulo-pagina" : "momento",
    titleHeight: textMeasures(narrow ? "titulo-pagina" : "momento").lineHeight * 2,
    titleTop: short ? 14 : largeType ? 29 : 41,
  };
}

/**
 * «Tu pago está en revisión» (follow-ups 361 and 373): the woman of the logo
 * comes out from behind the layer at the foot. On a phone she reaches both
 * edges; she shrinks, whole, before the page scrolls.
 */
export function reviewLayout(window: Window, wide = false) {
  const { fontScale, height, insetBottom, insetTop, width } = window;
  const sheet = sheetFor(window, wide);
  const lying = wide && width > height;
  const text = Math.min(fontScale, textCap);
  const titleTop = insetTop + sheet.titleTop;
  const lineTop = height < 740 && !wide ? 8 : 12;
  const words =
    titleTop +
    sheet.titleHeight * Math.min(fontScale, titleCap) +
    lineTop +
    textMeasures("cuerpo").lineHeight * text * (lying ? 1 : 2);
  const foot = Math.max(insetBottom + 8, sheet.foot);
  const row = Math.max(46, textMeasures("valor").lineHeight * text + 12);
  const layer =
    sheet.padding + row * 2 + 1 + sheet.buttonGap + (sheet.size === "tall" ? 60 : 54) + foot;
  const room = height - words - layer - sheet.gap;
  const scale = Math.max(smallestScale, Math.min(sheet.scale, room / drawn.seen));
  const cut = !wide && drawn.phone.width * scale >= width - 0.5;
  const file = cut ? drawn.phone : drawn.wide;
  // The sheet's left edge: her head stands a little left of the screen's middle.
  const origin = wide
    ? width / 2 - (lying ? 150 : 140) * scale
    : (width - drawn.phone.width * scale) * 0.365;
  return {
    buttonGap: sheet.buttonGap,
    buttonSize: sheet.size,
    /** Her drawing, from the top of its room; the layer covers its foot. */
    figure: {
      height: drawn.height * scale,
      left: origin + file.left * scale,
      top: 0,
      width: file.width * scale,
    },
    figureRoom: drawn.seen * scale,
    foot,
    gap: sheet.gap,
    lineTop,
    /** On a lying tablet the title and the line are one row each. */
    oneRow: lying,
    padding: sheet.padding,
    radius: wide ? 40 : 32,
    title: sheet.title,
    titleTop,
    /** Whether she is drawn whole, or cut at the phone's two edges. */
    whole: !cut,
  };
}
