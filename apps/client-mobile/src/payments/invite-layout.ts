import { tabletMinimumWidth } from "@pilates/mobile-core";

type Window = { fontScale: number; height: number; insetTop: number; width: number };

/** One friend's half of the drawing: its height over its width. */
const friendRatio = 910 / 1480;

/** The type size from which the code's card stacks and the friends shrink. */
const largeTypeScale = 1.2;

/** What `Screen` leaves between the status bar and a screen's back control. */
const topPadding = 16;

/** Friends and circle on a phone, for one friend `width` points wide. */
function phoneDrawing(width: number, top: number, share: number, circleShare: number) {
  const friend = width * share;
  const height = friend * friendRatio;
  const size = width * (480 / 390);
  // The circle ends at the friends' waist, so its foot follows their height.
  return {
    circle: { size, top: top + height * circleShare - size },
    friends: { height, top, width: friend * 2 },
  };
}

/**
 * «Invita a una amiga» (follow-up 356): the pink circle, the two friends and
 * the spaces under them, measured from the top of the screen as the sheets do
 * (62 pt to the back control on a phone, 34 on a tablet, 22 on a short phone).
 */
export function inviteLayout({ fontScale, height, insetTop, width }: Window) {
  const backTop = insetTop + topPadding;
  const largeType = fontScale > largeTypeScale;
  if (width >= tabletMinimumWidth) {
    const onItsSide = width > height;
    const shared = { backTop, column: 460, largeType, margin: 0, narrow: false } as const;
    return onItsSide
      ? ({
          ...shared,
          circle: { size: 1100, top: backTop - 824 },
          friends: { height: 313, top: backTop + 6, width: 1020 },
          gaps: { code: 22, subtitle: 8, title: 24 },
          oneLineTitle: true,
          title: "titulo-56",
        } as const)
      : ({
          ...shared,
          circle: { size: 1010, top: backTop - 624 },
          friends: { height: 364, top: backTop + 76, width: 1184 },
          gaps: { code: 30, subtitle: 8, title: 36 },
          oneLineTitle: false,
          title: "titulo-68",
        } as const);
  }
  const narrow = width < 360;
  const short = narrow || height < 740;
  const drawing = short
    ? phoneDrawing(width, backTop + 36, 0.76, 0.935)
    : largeType
      ? phoneDrawing(width, backTop + 42, 0.6957, 0.887)
      : phoneDrawing(width, backTop + 62, 0.9487, 0.844);
  return {
    ...drawing,
    backTop,
    column: undefined,
    gaps: {
      code: short ? 12 : largeType ? 10 : 20,
      subtitle: narrow ? 4 : 8,
      title: short ? 10 : largeType ? 12 : 22,
    },
    largeType,
    margin: narrow ? 16 : 24,
    narrow,
    oneLineTitle: false,
    title: narrow ? "titulo-36" : "titulo-44",
  } as const;
}

export type InviteLayout = ReturnType<typeof inviteLayout>;
