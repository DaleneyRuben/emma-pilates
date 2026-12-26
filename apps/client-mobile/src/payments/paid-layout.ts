import { illustrationAspect, type TextVariant } from "@pilates/mobile-core";

type Window = { fontScale: number; height: number; insetTop: number; width: number };

/** The woman's room in the sheet the other sizes are drawn from (390 × 844), and its height. */
const sheetFigure = 322;
const sheetHeight = 304;
/** The type size from which the figure shrinks. */
const largeTypeScale = 1.2;

/** «¡Pago confirmado!» in one line on a phone, and how far it grows. */
const titleWidth = 315;
export const titleCap = 1.1;

/** The drawing, its circle, leaves and dots, around the woman's room; and where that room ends. */
function drawing(room: number, middle: number, top: number) {
  const scale = room / sheetFigure;
  const width = 374 * scale;
  return {
    figure: {
      height: width / illustrationAspect.paymentConfirmed,
      left: middle - 187 * scale,
      top: top - 2 * scale,
      width,
    },
    foot: top + sheetHeight * scale,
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
 * «¡Pago confirmado!» (follow-up 360): the woman of the logo among leaves
 * and confetti, the title and the two layers, by the
 * screen's size.
 */
export const paidLayout = (window: Window, wide = false) =>
  wide ? tabletLayout(window) : phoneLayout(window);

export type PaidLayout = ReturnType<typeof paidLayout>;
