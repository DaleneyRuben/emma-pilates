import {
  illustrationAspect,
  maxTextScale,
  textMeasures,
  type TextVariant,
} from "@pilates/mobile-core";

type Window = {
  fontScale: number;
  /** The room the tab bar and the fade over it take at the screen's foot. */
  foot: number;
  height: number;
  /** The status bar's height. */
  top: number;
  width: number;
};

/** How many words stand under the figure: 1 with a second action, 2 with a reason too. */
export type StageWords = 0 | 1 | 2;

export type StageContent = {
  /** The guest's «Bienvenida»: she stands close up inside an arch. */
  guest?: boolean;
  /** A promotion stands under the button. */
  promotion?: boolean;
  words?: StageWords;
};

type Box = { height: number; left: number; top: number; width: number };

/** How much wider than her own room the woman's drawing is: its leaves stand out of it. */
const figureShare = 350 / 346;
/** The arch's height over its width, the guest's drawing's own. */
const archRatio = 1.325;
/** The type size from which the figure shrinks. */
const largeTypeScale = 1.2;
/** The sheets' lying tablet, and the foot of its greeting. */
const sideSheet = { header: 174, height: 834, width: 1194 };
/** The standing tablet's sheet: a shorter one shrinks the figure. */
const standingHeight = 1194;
const tabletMargin = 32;

/** The solid button's height. */
const stageButton = 54;

const between = (low: number, value: number, high: number) => Math.max(low, Math.min(value, high));

function figureIn(middle: number, room: number) {
  const width = room * figureShare;
  const height = width / illustrationAspect.home;
  return { figure: { height, left: middle - width / 2, top: 0, width } satisfies Box };
}

const archIn = (middle: number, width: number): Box => ({
  height: width * archRatio,
  left: middle - width / 2,
  top: 0,
  width,
});

const guestTitle = textMeasures("titulo-pagina").lineHeight;
/** «Te invitó Lucía» over the title and «Úsala antes del…» under it. */
const guestLines = textMeasures("valor").lineHeight + textMeasures("cuerpo").lineHeight;
/** The greeting over the arch: the header's paddings, its round buttons and her name. */
const greeting = 76 + guestTitle;
/** From this width on, «Tu clase gratis de invitada» takes one line. */
const oneLineTitle = 389;
/** Under this width the woman no longer reads: the page scrolls instead. */
const narrowestArch = 88;

/** The widest arch that leaves the whole button above the tab bar (follow-up 376). */
function archRoom({ fontScale, foot, height, top, width }: Window, gaps: number) {
  const title = guestTitle * (width < oneLineTitle || fontScale > 1 ? 2 : 1);
  // What larger type adds: the title grows to 1.25 times; the other lines and the button's label, to `maxTextScale`.
  const larger =
    title * (Math.min(fontScale, 1.25) - 1) +
    (guestLines + textMeasures("valor").lineHeight) * (Math.min(fontScale, maxTextScale) - 1);
  const words = guestLines + 12 + title + larger;
  const room = height - top - foot - greeting - words - stageButton - gaps;
  return Math.max(narrowestArch, Math.floor(room / archRatio));
}

function phoneLayout({ fontScale, foot, height, top, width }: Window, content: StageContent) {
  const { guest = false, promotion = false, words = 0 } = content;
  const narrow = width < 360;
  const short = narrow || height < 740;
  const compact = !short && width < 375;
  const largeType = !short && fontScale > largeTypeScale;
  const pick = <Value>(values: readonly [Value, Value, Value, Value, Value]) =>
    values[narrow ? 0 : short ? 1 : largeType ? 2 : compact ? 3 : 4];
  const figureWidth = pick([
    [206, 190, 170],
    [262, 240, 200],
    [250, 250, 230],
    [326, 306, 280],
    [346, 320, 290],
  ])[words]!;
  const drawingTop = guest ? pick([2, 4, 8, 10, 12]) : 0;
  const actionsGap = guest ? (short ? 12 : 22) : 14;
  const wordsGap = guest ? (short ? 12 : 18) : short ? 8 : 14;
  const archWidth = Math.min(
    promotion ? pick([120, 104, 170, 170, 180]) : pick([120, 190, 170, 220, 240]),
    archRoom({ fontScale, foot, height, top, width }, drawingTop + wordsGap + actionsGap),
  );
  return {
    actionsGap,
    big: false,
    column: undefined as { left: number; width: number } | undefined,
    // The header already leaves 8 pt under the greeting.
    drawingTop,
    hello: "titulo-pagina" as TextVariant,
    // The screen's side padding, which the drawing crosses.
    margin: 16,
    side: undefined as { minHeight: number } | undefined,
    title: (guest ? "titulo-pagina" : "titulo-seccion") as TextVariant,
    /** From the figure to its words. */
    wordsGap,
    ...(guest
      ? { arch: archIn(width / 2, archWidth), figure: undefined }
      : { arch: undefined, ...figureIn(width / 2 + 4, figureWidth) }),
  };
}

function tabletLayout({ height, width }: Window, content: StageContent) {
  const { guest = false, promotion = false, words = 0 } = content;
  const common = {
    actionsGap: guest ? 26 : 20,
    big: true,
    hello: "titulo-pagina" as TextVariant,
    margin: tabletMargin,
    title: (guest ? "titulo-pagina" : "titulo-seccion") as TextVariant,
  };
  if (width > height) {
    // The figure on the left, the words in a column on the right.
    const scale = Math.min(1, width / sideSheet.width);
    const offset = Math.max(0, (width - sideSheet.width) / 2);
    const columnLeft = offset + 610 * scale;
    const figure = figureIn(offset + 311 * scale, 530 * scale);
    const archWidth = between(240, (height - 344) / archRatio, 370);
    return {
      ...common,
      column: { left: columnLeft, width: Math.min(460, width - columnLeft - tabletMargin) },
      drawingTop: (guest ? 206 : 226) - sideSheet.header,
      // Its middle is the sheet's: between 150 pt and the tab bar.
      side: { minHeight: height - 302 },
      wordsGap: 0,
      ...(guest
        ? {
            arch: archIn(offset + 311 * scale, archWidth),
            figure: undefined,
          }
        : { arch: undefined, ...figure }),
    };
  }
  const missing = Math.max(0, standingHeight - height);
  const tall = height >= 1240;
  const figureWidth = Math.min(
    width - 2 * tabletMargin,
    Math.max(400, [640, 600, 560][words]! - missing * 1.4),
  );
  const archWidth = Math.max(
    240,
    (promotion ? (tall ? 400 : 330) : tall ? 440 : 420) - missing * 0.7,
  );
  return {
    ...common,
    column: undefined as { left: number; width: number } | undefined,
    drawingTop: guest ? (tall ? 48 : 32) : 36,
    side: undefined as { minHeight: number } | undefined,
    wordsGap: 34,
    ...(guest
      ? { arch: archIn(width / 2, archWidth), figure: undefined }
      : { arch: undefined, ...figureIn(width / 2, figureWidth) }),
  };
}

/**
 * Inicio while there is nothing to show of a Plan (follow-up 360): the woman of
 * the logo, or the guest's arch; the greeting and the words, by the screen's size. The
 * drawing is measured from the screen's left edge and its own top.
 */
export const homeStageLayout = (window: Window, wide: boolean, content: StageContent = {}) =>
  wide ? tabletLayout(window, content) : phoneLayout(window, content);

export type HomeStageLayout = ReturnType<typeof homeStageLayout>;
