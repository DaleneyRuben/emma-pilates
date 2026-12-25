import { brand, type TextVariant } from "@pilates/mobile-core";

type Window = { fontScale: number; height: number; insetTop: number; width: number };

/** The figure's height over its width (`leg.png`). */
const legRatio = 1154 / 1221;
/** The figure's width in the sheet the other sizes are drawn from (390 × 844). */
const sheetFigure = 322;
/** The type size from which the figure shrinks. */
const largeTypeScale = 1.2;

/** «¡Pago confirmado!» in one line on a phone, and how far it grows. */
const titleWidth = 315;
export const titleCap = 1.1;

/** Each dot in that sheet: left, top, size and colour. */
const sheetDots = [
  [30, 170, 16, brand.outline],
  [22, 270, 9, brand.rosaProfundo],
  [76, 96, 12, brand.rosaProfundo],
  [350, 262, 18, brand.arena],
  [40, 226, 7, brand.arena],
  [118, 72, 8, brand.outline],
  [46, 122, 10, brand.arena],
  [334, 300, 8, brand.outline],
  [262, 84, 10, brand.rosaEmpolvado],
] as const;

/** The figure, its circle and where the sheet's own corner falls, from the figure's place. */
function drawing(figureWidth: number, middle: number, figureTop: number) {
  const scale = figureWidth / sheetFigure;
  // The sheet's middle, 195, is `middle`.
  const originLeft = middle - 195 * scale;
  const originTop = figureTop - 66 * scale;
  return {
    circle: { left: originLeft + 60 * scale, size: 250 * scale, top: originTop + 108 * scale },
    figure: {
      height: figureWidth * legRatio,
      left: originLeft + 36 * scale,
      top: figureTop,
      width: figureWidth,
    },
    originLeft,
    originTop,
    scale,
  };
}

function phoneLayout({ fontScale, height, insetTop, width }: Window) {
  const narrow = width < 360;
  const short = narrow || height < 740;
  const compact = !short && width < 375;
  const largeType = fontScale > largeTypeScale;
  const figureWidth = largeType && !short ? 230 : narrow ? 188 : short ? 250 : compact ? 290 : 322;
  return {
    ...drawing(figureWidth, width / 2, insetTop + (narrow ? 19 : compact ? 25 : 20)),
    actionsPadding: 18,
    big: false,
    branch: narrow
      ? { right: -12, top: 14, width: 67.2 }
      : short
        ? { right: -16, top: 18, width: 84 }
        : compact
          ? { right: -20, top: 24, width: 100.8 }
          : undefined,
    margin: narrow ? 16 : 24,
    /** How much of the plan's layer the actions cover. */
    overlap: 30,
    plan: (short ? "titulo-pagina" : "titulo-pagina") as TextVariant,
    planPadding: short ? 14 : 20,
    radius: 32,
    /** Where the words and the layers start, beside the figure. */
    side: undefined as number | undefined,
    title: (narrow ? "titulo-pagina" : "momento") as TextVariant,
    /** From the figure's feet to the title. */
    titleGap: narrow ? 8 : short ? 12 : largeType ? 14 : 22,
    // A short phone keeps it in one line while it fits.
    twoLineTitle: !short || (!narrow && titleWidth * Math.min(fontScale, titleCap) > width - 48),
  };
}

function tabletLayout({ height, width }: Window) {
  const common = {
    actionsPadding: 30,
    big: true,
    branch: { right: -26, top: 39, width: 145.6 },
    overlap: 36,
    plan: "titulo-pagina" as TextVariant,
    planPadding: 28,
    radius: 40,
    twoLineTitle: false,
  };
  if (width > height) {
    // The figure on the left, the title and the layers on the right (1194 × 834).
    const side = (width * 630) / 1194;
    const figureWidth = Math.min(520, (side * 520) / 630, height * 0.6235);
    return {
      ...common,
      ...drawing(figureWidth, side / 2, (height * 163) / 834),
      margin: 48,
      side: side as number | undefined,
      title: (width < 1120 ? "momento" : "momento-tableta") as TextVariant,
      titleGap: 0,
    };
  }
  return {
    ...common,
    ...drawing(Math.min(590, height * 0.494), width / 2, height >= 1240 ? 111 : 91),
    margin: 56,
    side: undefined as number | undefined,
    title: "momento-tableta" as TextVariant,
    titleGap: 44,
  };
}

/**
 * «¡Pago confirmado!» (follow-up 360): the figure with her leg up, the circle
 * behind her, the ground's branch, the title and the two layers, by the
 * screen's size.
 */
export const paidLayout = (window: Window, wide = false) =>
  wide ? tabletLayout(window) : phoneLayout(window);

export type PaidLayout = ReturnType<typeof paidLayout>;

export const paidDots = ({ originLeft, originTop, scale }: PaidLayout) =>
  sheetDots.map(([left, top, size, fill]) => ({
    fill,
    left: originLeft + left * scale,
    size: size * scale,
    top: originTop + top * scale,
  }));
