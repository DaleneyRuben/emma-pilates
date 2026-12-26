import { illustrationAspect, tabletMinimumWidth } from "@pilates/mobile-core";

type Window = { fontScale: number; height: number; insetTop: number; width: number };

/** The gift box on the 390 pt board, at the scale 1 of every size here. */
const giftBox = { height: 340 / illustrationAspect.giftBox, width: 340 };
/** A regular phone draws it smaller, so that «Tus invitadas» stands whole over the tab bar (follow-up 382). */
const regularSize = 312 / giftBox.width;
/** From the top of its room at scale 1: up to the drawing, and down to where the title's gap starts. */
const room = { above: 34, foot: 230 };

/** The type size from which the code's card stacks and the gift box shrinks. */
const largeTypeScale = 1.2;

/** What `Screen` leaves between the status bar and a screen's back control. */
const topPadding = 16;

/** The lying tablet's sheet: the drawing keeps clear of the status bar over it (follow-up 383). */
const sideSheet = {
  foot: 210,
  height: 834,
  insetTop: 18,
  scale: 510 / 370,
  size: 0.93,
  smallest: 0.81,
};

/** An upright tablet's: all that stands under the drawing's foot, with the bar and the longest lines. */
const uprightSheet = { scale: 1.6, under: 596 };

/** The gift box centred on a screen, its top or its floor at a height. */
function giftBoxIn(screen: number, scale: number, at: { bottom: number } | { top: number }) {
  const width = giftBox.width * scale;
  const height = giftBox.height * scale;
  const top = "top" in at ? at.top : at.bottom - height;
  return { height, left: (screen - width) / 2, top, width };
}

/** The drawing with its foot, which is where the title's gap starts. */
function standing(screen: number, scale: number, roomTop: number) {
  return {
    figure: giftBoxIn(screen, scale, { top: roomTop - room.above * scale }),
    figureFoot: roomTop + room.foot * scale,
  };
}

/** The same, with the title right under the drawing. */
function regular(screen: number, scale: number, roomTop: number) {
  const figure = giftBoxIn(screen, scale * regularSize, { top: roomTop - room.above * scale });
  return { figure, figureFoot: figure.top + figure.height };
}

/** Upright, only a low tablet (768 × 1024) shrinks the drawing, for the same reason as a lying one. */
function upright({ height, width }: Window, roomTop: number) {
  const free = (height - uprightSheet.under - roomTop) / room.foot;
  return standing(width, Math.max(1, Math.min(uprightSheet.scale, free)), roomTop);
}

/** On a lower tablet the drawing gives up the missing height, so that «Tus invitadas» stays over the bar. */
function lying({ height, insetTop, width }: Window, roomTop: number) {
  const { foot, scale: largest, size, smallest } = sideSheet;
  const missing = Math.max(0, sideSheet.height - height + insetTop - sideSheet.insetTop);
  const scale = Math.max(smallest, largest - missing / foot);
  const figureFoot = roomTop + foot * scale;
  return { figure: giftBoxIn(width, scale * size, { bottom: figureFoot }), figureFoot };
}

/**
 * «Invita a una amiga» (follow-ups 356, 358 and 381 to 383): the drawing
 * and the spaces under them, measured from the top of the screen as the sheets do
 * (62 pt to the back control on a phone, 34 on a tablet, 22 on a short phone).
 */
export function inviteLayout(window: Window) {
  const { fontScale, height, insetTop, width } = window;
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
          ...lying(window, backTop + 18),
          gaps: { code: 22, subtitle: 8, title: 24 },
          oneLineTitle: true,
          title: "momento-tableta",
        } as const)
      : ({
          ...shared,
          ...upright(window, backTop + 76),
          gaps: { code: 30, subtitle: 8, title: 36 },
          oneLineTitle: false,
          title: "momento-tableta",
        } as const);
  }
  const narrow = width < 360;
  const short = narrow || height < 740;
  const [share, roomTop] = short ? [0.76, 36] : largeType ? [0.6957, 42] : [0.9487, 62];
  const place = short || largeType ? standing : regular;
  return {
    ...place(width, (width * share) / 370, backTop + roomTop),
    backTop,
    column: undefined,
    gaps: {
      code: short ? 12 : largeType ? 10 : 20,
      subtitle: narrow ? 4 : 8,
      title: short ? 10 : largeType ? 12 : 24,
    },
    largeType,
    margin: narrow ? 16 : 24,
    narrow,
    oneLineTitle: false,
    title: narrow ? "titulo-pagina" : "momento",
  } as const;
}

export type InviteLayout = ReturnType<typeof inviteLayout>;
