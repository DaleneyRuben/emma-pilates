import { illustrationAspect, tabletMinimumWidth, type TextVariant } from "@pilates/mobile-core";

type Window = { fontScale: number; height: number; insetTop: number; width: number };

/** What `Screen` leaves between the status bar and a screen's back control. */
const topPadding = 16;
/** The type size from which a Plan's layer stacks its lines. */
const largeTypeScale = 1.2;

type Titles = { comingSoon: TextVariant; plans: TextVariant };

/** The friend with her right edge at `right`, and the circle behind her back. */
function drawing({ right, top, width }: { right: number; top: number; width: number }) {
  const left = right - width;
  return {
    circle: { left: left + width * 0.4624, size: width * 0.58, top: top + width * 0.016 },
    friend: { height: width / illustrationAspect.friend, left, top, width },
  };
}

/**
 * «Elige tu plan» (follow-up 357): the friend, the circle behind her, the
 * title, the ground's branch, and where the offer starts under them, measured from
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
      const friendWidth = panelLeft * 0.8983;
      const friendHeight = friendWidth / illustrationAspect.friend;
      return {
        ...shared,
        ...drawing({ right: panelLeft - 30, top: height - 116 - friendHeight, width: friendWidth }),
        branch: { right: -26, top: backTop + 5, width: 145.6 },
        contentTop: backTop + 12,
        margin: 40,
        panelLeft,
        titleLeft: 56,
        titles: { comingSoon: "titulo-42", plans: "titulo-80" } as Titles,
        titleTop: backTop + 74,
      };
    }
    const friendWidth = width * 0.863;
    const top = backTop + width * 0.1395;
    return {
      ...shared,
      ...drawing({ right: width, top, width: friendWidth }),
      branch: { right: -18, top: backTop - 4, width: 100.8 },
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
  const top = backTop + (narrow ? 58 : short ? 62 : compact ? 68 : 58);
  const margin = narrow ? 16 : 24;
  return {
    ...drawing({ right: width, top, width: friendWidth }),
    backTop,
    branch: narrow
      ? { right: -8, top: backTop - 8, width: 47 }
      : short || compact
        ? { right: -10, top: backTop - 8, width: 56 }
        : { right: -12, top: backTop - 28, width: 69.4 },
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

/** The longer title of «Muy pronto abrimos» takes a smaller circle on a phone. */
export function comingSoonCircle({ circle, tablet }: Pick<PlanLayout, "circle" | "tablet">) {
  return tablet ? circle : { left: circle.left + 18, size: circle.size - 18, top: circle.top + 8 };
}
