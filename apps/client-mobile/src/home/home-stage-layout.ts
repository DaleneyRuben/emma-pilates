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
  /** The guest's «Bienvenida»: a gifted mat in place of the woman. */
  guest?: boolean;
  /** A promotion stands under the button. */
  promotion?: boolean;
  words?: StageWords;
};

type Box = { height: number; left: number; top: number; width: number };

/** How much wider than her own room the woman's drawing is: its leaves stand out of it. */
const figureShare = 350 / 346;
/** The guest's room on a 390 pt phone and her gifted mat inside it (follow-up 380). */
const guestRoom = { height: 250, screen: 390, top: 4, width: 296 };
/** The guest's sizes come from the arch her drawing had: its height over its width. */
const archRatio = 1.325;
/** The mat's room against that arch's height, on a standing tablet and on a lying one (follow-up 383). */
const matShare = { lying: 430 / 490, standing: 0.82 };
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

function giftedMatIn(middle: number, height: number): Box {
  const width = (guestRoom.width * height) / guestRoom.height;
  return {
    height: width / illustrationAspect.giftedMat,
    left: middle - width / 2,
    top: (guestRoom.top * height) / guestRoom.height,
    width,
  };
}

const guestTitle = textMeasures("titulo-pagina").lineHeight;
/** «Te invitó Lucía» over the title and «Úsala antes del…» under it. */
const guestLines = textMeasures("valor").lineHeight + textMeasures("cuerpo").lineHeight;
/** The greeting over the drawing: the header's paddings, its round buttons and her name. */
const greeting = 76 + guestTitle;
/** From this width on, «Tu clase gratis de invitada» takes one line. */
const oneLineTitle = 389;
/** Under this height the drawing no longer reads: the page scrolls instead. */
const lowestGuest = 88 * archRatio;

/** The highest drawing that leaves the whole button above the tab bar (follow-up 376). */
function guestHeight({ fontScale, foot, height, top, width }: Window, gaps: number) {
  const title = guestTitle * (width < oneLineTitle || fontScale > 1 ? 2 : 1);
  // What larger type adds: the title grows to 1.25 times; the other lines and the button's label, to `maxTextScale`.
  const larger =
    title * (Math.min(fontScale, 1.25) - 1) +
    (guestLines + textMeasures("valor").lineHeight) * (Math.min(fontScale, maxTextScale) - 1);
  const words = guestLines + 12 + title + larger;
  return Math.max(lowestGuest, height - top - foot - greeting - words - stageButton - gaps);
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
  const guestDrawing = Math.min(
    (guestRoom.height * width) / guestRoom.screen,
    (promotion ? pick([120, 104, 170, 170, 180]) : pick([120, 190, 170, 220, 240])) * archRatio,
    guestHeight({ fontScale, foot, height, top, width }, drawingTop + wordsGap + actionsGap),
  );
  const figure: Box = guest
    ? giftedMatIn(width / 2, guestDrawing)
    : figureIn(width / 2 + 4, figureWidth).figure;
  return {
    actionsGap,
    big: false,
    column: undefined as { left: number; width: number } | undefined,
    drawingHeight: guest ? guestDrawing : figure.height,
    // The header already leaves 8 pt under the greeting.
    drawingTop,
    figure,
    guest,
    hello: "titulo-pagina" as TextVariant,
    // The screen's side padding, which the drawing crosses.
    margin: 16,
    side: undefined as { minHeight: number } | undefined,
    title: (guest ? "titulo-pagina" : "titulo-seccion") as TextVariant,
    /** From the figure to its words. */
    wordsGap,
  };
}

/** A tablet's drawing: the guest's mat, in a room `matHeight` high, or the woman of the logo. */
function tabletDrawing(guest: boolean, middle: number, matHeight: number, figureWidth: number) {
  const figure = guest ? giftedMatIn(middle, matHeight) : figureIn(middle, figureWidth).figure;
  return { drawingHeight: guest ? matHeight : figure.height, figure };
}

function tabletLayout({ height, width }: Window, content: StageContent) {
  const { guest = false, promotion = false, words = 0 } = content;
  const common = {
    actionsGap: guest ? 26 : 20,
    big: true,
    guest,
    hello: "titulo-pagina" as TextVariant,
    margin: tabletMargin,
    title: (guest ? "titulo-pagina" : "titulo-seccion") as TextVariant,
  };
  if (width > height) {
    // The figure on the left, the words in a column on the right.
    const scale = Math.min(1, width / sideSheet.width);
    const offset = Math.max(0, (width - sideSheet.width) / 2);
    const columnLeft = offset + 610 * scale;
    const archHeight = between(240 * archRatio, height - 344, 370 * archRatio);
    const matHeight = archHeight * matShare.lying;
    return {
      ...common,
      column: { left: columnLeft, width: Math.min(460, width - columnLeft - tabletMargin) },
      // The mat's middle stands 11 pt over the arch's.
      drawingTop: (guest ? 195 + (archHeight - matHeight) / 2 : 226) - sideSheet.header,
      // Its middle is the sheet's: between 150 pt and the tab bar.
      side: { minHeight: height - 302 },
      wordsGap: 0,
      ...tabletDrawing(guest, offset + 311 * scale, matHeight, 530 * scale),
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
    ...tabletDrawing(guest, width / 2, archWidth * archRatio * matShare.standing, figureWidth),
  };
}

/**
 * Inicio while there is nothing to show of a Plan (follow-up 360): the woman of
 * the logo, or the guest's drawing; the greeting and the words, by the screen's size. The
 * drawing is measured from the screen's left edge and its own top.
 */
export const homeStageLayout = (window: Window, wide: boolean, content: StageContent = {}) =>
  wide ? tabletLayout(window, content) : phoneLayout(window, content);

export type HomeStageLayout = ReturnType<typeof homeStageLayout>;
