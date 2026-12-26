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

/** The widest line of each title, «Emma Pilates» and «tu plan», and how much a title grows with the type. */
const widestLine = { comingSoon: 181, plans: 121, plansNarrow: 94 };
export const titleCap = 1.1;
/** The Reformer's room at 390 pt: its width, its height and the space at its right. */
const reformer = { height: 252 / illustrationAspect.reformer, right: 8, width: 252 };
/** From the machine's bar to the screen's edge: «tu plan» may stand over the circle, never over the bar. */
const fromBar = 228;

/** The Reformer of a phone (follow-up 380): whole over the offer's sheet, its floor at `floor`. */
function reformerIn({ floor, right, scale }: { floor: number; right: number; scale: number }) {
  return {
    height: reformer.height * scale,
    left: right - (reformer.right + reformer.width) * scale,
    top: floor - reformer.height * scale,
    width: reformer.width * scale,
  };
}

/**
 * «Elige tu plan» (follow-ups 357 and 380): the drawing, the title and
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
      // Whole on the left; the panel covers the tip of her leaves.
      const figure = {
        height: figureHeight,
        left: panelLeft * 0.0203,
        top: height - 82 - figureHeight,
        width: figureWidth,
      };
      return {
        ...shared,
        figures: { comingSoon: figure, plans: figure },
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
      figures: { comingSoon: figure, plans: figure },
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
  const room = width * (narrow ? 0.8 : short ? 0.8267 : 0.9535);
  const top = backTop + (narrow ? 58 : short ? 62 : compact ? 68 : 58);
  const { foot } = drawing({ right: width, room, top });
  const margin = narrow ? 16 : 24;
  const scale = room / sheetRoom;
  const floor = top + 188 * scale;
  const beside = (line: number) => width - margin - line * Math.min(fontScale, titleCap);
  const words = narrow ? widestLine.plansNarrow : widestLine.plans;
  const plansScale = Math.min(scale, (beside(words) - 4) / fromBar);
  // «Muy pronto» is wider: the drawing shrinks to stand whole beside it, 10 pt away.
  const comingSoonScale = Math.min(
    scale,
    (beside(widestLine.comingSoon) - 10) / (reformer.right + reformer.width),
  );
  return {
    backTop,
    contentTop: foot - 8,
    figures: {
      comingSoon: reformerIn({ floor, right: width, scale: comingSoonScale }),
      plans: reformerIn({ floor, right: width, scale: plansScale }),
    },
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
