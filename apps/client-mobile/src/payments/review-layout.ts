import { illustrationAspect, textMeasures, type TextVariant } from "@pilates/mobile-core";

type Window = {
  fontScale: number;
  height: number;
  insetBottom: number;
  insetTop: number;
  width: number;
};

/**
 * The drawing's measures, in the points of its 390 pt sheet, and the height it
 * has over the layer (`seen`). A phone draws the ring whole; on a tablet the
 * layer covers the woman's foot.
 */
const drawn = {
  ring: { height: 330 / illustrationAspect.ringClock, top: 2, width: 330 },
  seen: 322,
  woman: { height: 366, left: -164, width: 650 },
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
 * «Tu pago está en revisión» (follow-ups 361, 373 and 380): the ring as a clock
 * over the layer at the foot, or on a tablet the woman of the logo coming out
 * from behind it. The drawing shrinks, whole, before the page scrolls.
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
  const { ring, woman } = drawn;
  return {
    buttonGap: sheet.buttonGap,
    buttonSize: sheet.size,
    /** The drawing, from the top of its room. */
    figure: wide
      ? {
          height: woman.height * scale,
          // Her head stands a little left of the screen's middle.
          left: width / 2 + (woman.left - (lying ? 150 : 140)) * scale,
          top: 0,
          width: woman.width * scale,
        }
      : {
          height: ring.height * scale,
          left: (width - ring.width * scale) / 2,
          top: ring.top * scale,
          width: ring.width * scale,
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
  };
}
