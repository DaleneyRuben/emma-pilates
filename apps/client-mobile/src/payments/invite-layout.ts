import { tabletMinimumWidth } from "@pilates/mobile-core";

type Window = { fontScale: number; height: number; insetTop: number; width: number };

/** One friend's half of the drawing: its height over its width. */
const friendRatio = 910 / 1480;

/** The type size from which the code's card stacks and the friends shrink. */
const largeTypeScale = 1.2;

/** What `Screen` leaves between the status bar and a screen's back control. */
const topPadding = 16;

/** Both friends, each `friend` points wide, and the circle behind them. */
function drawing(friend: number, top: number) {
  const width = friend * 2;
  return {
    circle: { size: width * 0.2998, top: top - width * 0.0377 },
    friends: { height: friend * friendRatio, top, width },
  };
}

/**
 * «Invita a una amiga» (follow-ups 356 and 358): the pink circle, the two
 * friends, the ground's branch and the spaces under them, measured from the top of the screen as the sheets do
 * (62 pt to the back control on a phone, 34 on a tablet, 22 on a short phone).
 */
export function inviteLayout({ fontScale, height, insetTop, width }: Window) {
  const backTop = insetTop + topPadding;
  const largeType = fontScale > largeTypeScale;
  if (width >= tabletMinimumWidth) {
    const onItsSide = width > height;
    const shared = {
      backTop,
      // Where the ground draws it by itself.
      branch: undefined,
      column: 460,
      largeType,
      margin: 0,
      narrow: false,
    } as const;
    return onItsSide
      ? ({
          ...shared,
          ...drawing(510, backTop + 18),
          gaps: { code: 22, subtitle: 8, title: 24 },
          oneLineTitle: true,
          title: "momento-tableta",
        } as const)
      : ({
          ...shared,
          ...drawing(592, backTop + 76),
          gaps: { code: 30, subtitle: 8, title: 36 },
          oneLineTitle: false,
          title: "momento-tableta",
        } as const);
  }
  const narrow = width < 360;
  const short = narrow || height < 740;
  const [share, friendsTop] = short ? [0.76, 36] : largeType ? [0.6957, 42] : [0.9487, 62];
  return {
    ...drawing(width * share, backTop + friendsTop),
    backTop,
    // Smaller where the friends' heads come near it.
    branch: narrow
      ? { right: -14, top: 14, width: 78.4 }
      : short
        ? { right: -16, top: 14, width: 95.2 }
        : width < 375
          ? { right: -14, top: 20, width: 84 }
          : undefined,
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
    title: narrow ? "titulo-pagina" : "momento",
  } as const;
}

export type InviteLayout = ReturnType<typeof inviteLayout>;
