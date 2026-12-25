import { illustrationAspect, tabletMinimumWidth } from "@pilates/mobile-core";

type Window = { fontScale: number; height: number; insetTop: number; width: number };

/** The drawing over the room its two women take: the leaves and the heart stand out of it. */
const share = 396 / 740;
/** Where the drawing starts over that room, and the circle's middle in it. */
const over = 38 / 740;
const middle = 195 / 396;

/** The type size from which the code's card stacks and the friends shrink. */
const largeTypeScale = 1.2;

/** What `Screen` leaves between the status bar and a screen's back control. */
const topPadding = 16;

/** The lying tablet's sheet, and the smallest room its friends keep on a lower one. */
const sideSheet = { friend: 510, height: 834, insetTop: 18, smallest: 300 };

/** The two friends, in a room `friend` points wide for each. */
function drawing(screen: number, friend: number, top: number) {
  const width = friend * 2 * share;
  return {
    friends: {
      height: width / illustrationAspect.inviteFriend,
      left: screen / 2 - width * middle,
      top: top - friend * 2 * over,
      width,
    },
  };
}

/** On a lower tablet the drawing gives up the missing height, so that «Tus invitadas» stays over the bar. */
function sideFriend(height: number, insetTop: number) {
  const missing = Math.max(0, sideSheet.height - height + insetTop - sideSheet.insetTop);
  const perPoint = (2 * share) / illustrationAspect.inviteFriend;
  return Math.max(sideSheet.smallest, sideSheet.friend - missing / perPoint);
}

/**
 * «Invita a una amiga» (follow-ups 356 and 358): the two friends
 * and the spaces under them, measured from the top of the screen as the sheets do
 * (62 pt to the back control on a phone, 34 on a tablet, 22 on a short phone).
 */
export function inviteLayout({ fontScale, height, insetTop, width }: Window) {
  const backTop = insetTop + topPadding;
  const largeType = fontScale > largeTypeScale;
  if (width >= tabletMinimumWidth) {
    const onItsSide = width > height;
    const shared = {
      backTop,
      column: 460,
      largeType,
      margin: 0,
      narrow: false,
    } as const;
    return onItsSide
      ? ({
          ...shared,
          ...drawing(width, sideFriend(height, insetTop), backTop + 18),
          gaps: { code: 22, subtitle: 8, title: 24 },
          oneLineTitle: true,
          title: "momento-tableta",
        } as const)
      : ({
          ...shared,
          ...drawing(width, 592, backTop + 76),
          gaps: { code: 30, subtitle: 8, title: 36 },
          oneLineTitle: false,
          title: "momento-tableta",
        } as const);
  }
  const narrow = width < 360;
  const short = narrow || height < 740;
  const [friendShare, friendsTop] = short ? [0.76, 36] : largeType ? [0.6957, 42] : [0.9487, 62];
  return {
    ...drawing(width, width * friendShare, backTop + friendsTop),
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
    title: narrow ? "titulo-pagina" : "momento",
  } as const;
}

export type InviteLayout = ReturnType<typeof inviteLayout>;
