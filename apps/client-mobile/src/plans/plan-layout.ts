import { illustrationAspect, tabletMinimumWidth, type TextVariant } from "@pilates/mobile-core";

type Window = { fontScale: number; height: number; insetTop: number; width: number };

/** What `Screen` leaves between the status bar and a screen's back control. */
const topPadding = 16;
/** The type size from which a Plan's layer stacks its lines. */
const largeTypeScale = 1.2;

type Titles = { comingSoon: TextVariant; plans: TextVariant };

/** The sheet's own measures: its 390 pt phone gives the woman 372, and the drawing 500. */
const sheetRoom = 372;
/** How much of the drawing the offer's sheet covers, so she comes out from behind it. */
const covered = 23;

/** The woman ending at the screen's right edge, with her circle and leaves around. */
function drawing({ right, room, top }: { right: number; room: number; top: number }) {
  const scale = room / sheetRoom;
  const width = 500 * scale;
  return {
    figure: {
      height: width / illustrationAspect.choosePlan,
      left: right - 434 * scale,
      top: top - 18 * scale,
      width,
    },
    /** Where the offer's sheet starts over her, before its own overlap. */
    foot: top + (room * 910) / 1480 - covered * scale,
  };
}

/**
 * «Elige tu plan» (follow-up 357): the woman of the logo, the title and
 * where the offer's sheet starts over them, measured from
 * the back control as the sheets do (62 pt on a phone, 34 on a tablet).
 */
export function planLayout({ fontScale, height, insetTop, width }: Window) {
  const backTop = insetTop + topPadding;
  const largeType = fontScale > largeTypeScale;
  if (width >= tabletMinimumWidth) {
    const shared = { backTop, compact: false, largeType, narrow: false, tablet: true } as const;
    if (width > height) {
      // Held sideways: the drawing stays on the left and the Plans scroll on a panel.
      const panelLeft = Math.round(width * 0.4941);
      const figureWidth = panelLeft * 1.038;
      const figureHeight = figureWidth / illustrationAspect.choosePlan;
      return {
        ...shared,
        // Whole on the left; the panel covers the tip of her leaves.
        figure: {
          height: figureHeight,
          left: panelLeft * 0.0203,
          top: height - 82 - figureHeight,
          width: figureWidth,
        },
        contentTop: backTop + 12,
        sheetHeight: height - backTop - 12,
        margin: 40,
        panelLeft,
        titleLeft: 56,
        titles: { comingSoon: "momento", plans: "momento-tableta" } as Titles,
        titleTop: backTop + 74,
      };
    }
    const { figure, foot } = drawing({
      right: width,
      room: width * 0.863,
      top: backTop + width * 0.1395,
    });
    return {
      ...shared,
      figure,
      contentTop: foot - 14,
      sheetHeight: height - foot + 14,
      margin: 56,
      panelLeft: undefined,
      titleLeft: 56,
      titles: { comingSoon: "momento-tableta", plans: "momento-tableta" } as Titles,
      titleTop: backTop + 78,
    };
  }
  const narrow = width < 360;
  const short = narrow || height < 740;
  const compact = width < 375;
  const { figure, foot } = drawing({
    right: width,
    room: width * (narrow ? 0.8 : short ? 0.8267 : 0.9535),
    top: backTop + (narrow ? 58 : short ? 62 : compact ? 68 : 58),
  });
  const margin = narrow ? 16 : 24;
  return {
    backTop,
    contentTop: foot - 8,
    figure,
    /** What the sheet needs to reach the screen's foot, where it holds little. */
    sheetHeight: height - foot + 8,
    // Under 375 pt the arrow goes up to the price's line.
    compact,
    largeType,
    margin,
    narrow,
    panelLeft: undefined,
    tablet: false,
    titleLeft: margin,
    titles: {
      comingSoon: "titulo-pagina",
      plans: narrow ? "titulo-pagina" : "momento",
    } as Titles,
    titleTop: backTop + (narrow ? 46 : short ? 48 : 50),
  };
}

export type PlanLayout = ReturnType<typeof planLayout>;
