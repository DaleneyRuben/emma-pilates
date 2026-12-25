import { tabletMinimumWidth } from "@pilates/mobile-core";

type Window = { fontScale: number; height: number; insetTop: number; width: number };

/** What `Screen` leaves between the status bar and a screen's back control. */
const topPadding = 16;
/** The type size from which the price goes under the arch. */
const largeTypeScale = 1.2;
/** What «próximo» and the space beside it need, at 42 pt and at the 44 of large type. */
const titleRoom = 144;
const largeTitleRoom = 150;

/**
 * Mi plan once the plan ended (follow-up 361): the arch, the title beside it,
 * how far both stand under the back control (`top`) and the ground's branch.
 */
export function endedPlanLayout({ fontScale, height, insetTop, width }: Window) {
  const backTop = insetTop + topPadding;
  if (width >= tabletMinimumWidth) {
    const shared = {
      branch: { right: -26, top: backTop + 5, width: 145.6 },
      gaps: { arch: 20, button: 26, price: 18, title: 10 },
      priceBelow: false,
      tablet: true,
    } as const;
    return width > height
      ? ({ ...shared, arch: { height: 386, width: 270 }, title: "proximo-58", top: 68 } as const)
      : ({ ...shared, arch: { height: 415, width: 290 }, title: "proximo-62", top: 166 } as const);
  }
  const narrow = width < 360;
  const largeType = fontScale > largeTypeScale;
  const priceBelow = narrow || largeType;
  const shared = {
    branch: narrow
      ? { right: -8, top: backTop - 8, width: 47 }
      : { right: -12, top: backTop - 28, width: 69.4 },
    gaps: { arch: 6, button: priceBelow ? 12 : 18, price: 12, title: 6 },
    priceBelow,
    tablet: false,
  } as const;
  if (narrow) {
    return {
      ...shared,
      arch: { height: 214, width: 150 },
      title: "proximo-34",
      top: 16,
    } as const;
  }
  const [archWidth, archHeight] = largeType ? [190, 272] : [204, 292];
  const room = largeType ? largeTitleRoom : titleRoom;
  const drawn = Math.min(archWidth, width - 2 * topPadding - room);
  return {
    ...shared,
    arch: { height: Math.round((archHeight * drawn) / archWidth), width: drawn },
    title: largeType ? "proximo-44" : "proximo-42",
    top: 24,
  } as const;
}
