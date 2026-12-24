import { illustrationAspect, tabletMinimumWidth, type TextVariant } from "@pilates/mobile-core";

type Window = { fontScale: number; height: number; insetTop: number; width: number };

/** What `Screen` leaves between the status bar and a screen's back control. */
const topPadding = 16;
/** The type size from which a Plan's layer stacks its lines. */
const largeTypeScale = 1.2;

type Titles = { comingSoon: TextVariant; plans: TextVariant };

/** The friend with her right edge at `right`, and the circle her foot stands on. */
function drawing({
  circle,
  right,
  top,
  width,
}: {
  circle: { foot: number; left: number; size: number };
  right: number;
  top: number;
  width: number;
}) {
  const height = width / illustrationAspect.friend;
  return {
    circle: { left: circle.left, size: circle.size, top: top + height + circle.foot - circle.size },
    friend: { height, left: right - width, top, width },
  };
}

/**
 * «Elige tu plan» (follow-up 357): the friend, the circle and the title from
 * the screen's top edge, and where the offer starts under them, measured from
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
      const friendWidth = panelLeft * 0.9492;
      const friendHeight = friendWidth / illustrationAspect.friend;
      return {
        ...shared,
        ...drawing({
          circle: { foot: -106, left: panelLeft * 0.495, size: panelLeft * 1.4576 },
          right: panelLeft,
          top: height - 118 - friendHeight,
          width: friendWidth,
        }),
        contentTop: backTop + 12,
        margin: 40,
        panelLeft,
        titleLeft: 56,
        titles: { comingSoon: "titulo-42", plans: "titulo-80" } as Titles,
        titleTop: backTop + 74,
      };
    }
    const friendWidth = width * 0.863;
    const top = backTop + 42;
    return {
      ...shared,
      ...drawing({
        circle: { foot: 31, left: width * 0.4555, size: width * 1.103 },
        right: width,
        top,
        width: friendWidth,
      }),
      contentTop: top + friendWidth / illustrationAspect.friend - 14,
      margin: 56,
      panelLeft: undefined,
      titleLeft: 56,
      titles: { comingSoon: "titulo-62", plans: "titulo-92" } as Titles,
      titleTop: backTop + 78,
    };
  }
  const narrow = width < 360;
  const short = narrow || height < 740;
  const compact = width < 375;
  const friendWidth = width * (narrow ? 0.8 : short ? 0.8267 : 0.9535);
  const top = backTop + (narrow ? 26 : short ? 28 : compact ? 34 : 32);
  const margin = narrow ? 16 : 24;
  return {
    ...drawing({
      circle: short
        ? { foot: narrow ? 4 : 9, left: width * (narrow ? 0.5188 : 0.512), size: width * 1.0664 }
        : { foot: -2, left: width * 0.4508, size: width * 1.2308 },
      right: width,
      top,
      width: friendWidth,
    }),
    backTop,
    // Over the drawing's last points, so its line ends clean on the block.
    contentTop: top + friendWidth / illustrationAspect.friend - 8,
    // Under 375 pt the arrow goes up to the price's line.
    compact,
    largeType,
    margin,
    narrow,
    panelLeft: undefined,
    tablet: false,
    titleLeft: margin,
    titles: (narrow
      ? { comingSoon: "titulo-27", plans: "titulo-40" }
      : short
        ? { comingSoon: "titulo-29", plans: "titulo-46" }
        : compact
          ? { comingSoon: "titulo-32", plans: "titulo-50" }
          : { comingSoon: "titulo-33", plans: "titulo-52" }) as Titles,
    titleTop: backTop + (narrow ? 46 : short ? 48 : 50),
  };
}

export type PlanLayout = ReturnType<typeof planLayout>;
