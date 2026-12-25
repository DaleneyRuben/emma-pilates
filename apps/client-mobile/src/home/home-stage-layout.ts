import { maxTextScale, textVariants, type TextVariant } from "@pilates/mobile-core";

type Window = { fontScale: number; height: number; insetTop: number; width: number };

/** How many words stand under the figure: 1 with a second action, 2 with a reason too. */
export type StageWords = 0 | 1 | 2;

export type StageContent = {
  /** The guest's «Bienvenida»: she stands close up inside an arch. */
  guest?: boolean;
  /** A notice stands between the greeting and the figure. */
  notice?: boolean;
  /** A promotion stands under the button. */
  promotion?: boolean;
  words?: StageWords;
};

type Box = { height: number; left: number; top: number; width: number };

/** Each drawing's height over its width (`stretch.png`, `welcome.png`, the arch). */
const stretchRatio = 850 / 1220;
export const welcomeRatio = 1051 / 853;
const archRatio = 1.325;
/** «Tu clase gratis de invitada» in one line, and what a second line adds. */
const guestTitleWidth = 354;
const guestTitleLine = textVariants["titulo-pagina"].lineHeight;
/** The type size from which the figure shrinks. */
const largeTypeScale = 1.2;
/** The sheets' lying tablet, and the foot of its greeting. */
const sideSheet = { header: 174, height: 834, width: 1194 };
/** The standing tablet's sheet: a shorter one shrinks the figure. */
const standingHeight = 1194;
const tabletMargin = 32;

const between = (low: number, value: number, high: number) => Math.max(low, Math.min(value, high));

function stretchIn(left: number, width: number) {
  const size = width * 0.64;
  const height = width * stretchRatio;
  return {
    circle: { left: left + width * 0.4566 - size / 2, size, top: height - width * 0.023 - size },
    figure: { height, left, top: 0, width } satisfies Box,
  };
}

const archIn = (middle: number, width: number): Box => ({
  height: width * archRatio,
  left: middle - width / 2,
  top: 0,
  width,
});

function phoneLayout({ fontScale, height, insetTop, width }: Window, content: StageContent) {
  const { guest = false, notice = false, promotion = false, words = 0 } = content;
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
  const drawnArch = promotion ? pick([120, 104, 170, 170, 180]) : pick([120, 190, 170, 220, 240]);
  // The title's second line comes out of the arch, so the button stays where it was.
  const wraps = guestTitleWidth * Math.min(fontScale, maxTextScale) > width - 32;
  const archWidth = wraps ? drawnArch - guestTitleLine / archRatio : drawnArch;
  return {
    actionsGap: guest ? (short ? 12 : 22) : 14,
    big: false,
    branch: notice
      ? { right: -16, top: insetTop + 194, width: 89.6 }
      : {
          right: short ? -16 : compact ? -24 : -20,
          // Under the bell and the avatar.
          top: insetTop + 62,
          width: narrow ? 78.4 : short ? 89.6 : 112,
        },
    column: undefined as { left: number; width: number } | undefined,
    // The header already leaves 8 pt under the greeting.
    drawingTop: guest ? pick([2, 4, 8, 10, 12]) : 0,
    hello: "titulo-pagina" as TextVariant,
    // The screen's side padding, which the drawing crosses.
    margin: 16,
    side: undefined as { minHeight: number } | undefined,
    title: (guest ? "titulo-pagina" : "titulo-seccion") as TextVariant,
    /** From the figure to its words. */
    wordsGap: guest ? (short ? 12 : 18) : short ? 8 : 14,
    ...(guest
      ? { arch: archIn(width / 2, archWidth), circle: undefined, figure: undefined }
      : { arch: undefined, ...stretchIn((width - figureWidth) / 2 + 4, figureWidth) }),
  };
}

function tabletLayout({ height, insetTop, width }: Window, content: StageContent) {
  const { guest = false, promotion = false, words = 0 } = content;
  const common = {
    actionsGap: guest ? 26 : 20,
    big: true,
    branch: { right: -26, top: insetTop + 80, width: 145.6 },
    hello: "titulo-pagina" as TextVariant,
    margin: tabletMargin,
    title: (guest ? "titulo-pagina" : "titulo-seccion") as TextVariant,
  };
  if (width > height) {
    // The figure on the left, the words in a column on the right.
    const scale = Math.min(1, width / sideSheet.width);
    const offset = Math.max(0, (width - sideSheet.width) / 2);
    const columnLeft = offset + 610 * scale;
    const figure = stretchIn(offset + 46 * scale, 530 * scale);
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
            circle: undefined,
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
      ? { arch: archIn(width / 2, archWidth), circle: undefined, figure: undefined }
      : { arch: undefined, ...stretchIn((width - figureWidth) / 2, figureWidth) }),
  };
}

/**
 * Inicio while there is nothing to show of a Plan (follow-up 360): the stretch
 * over the reformer with the circle behind her, or the guest's arch; the
 * greeting, the ground's branch and the words, by the screen's size. The
 * drawing is measured from the screen's left edge and its own top.
 */
export const homeStageLayout = (window: Window, wide: boolean, content: StageContent = {}) =>
  wide ? tabletLayout(window, content) : phoneLayout(window, content);

export type HomeStageLayout = ReturnType<typeof homeStageLayout>;
