import { tabletMinimumWidth } from "@pilates/mobile-core";

type Window = { fontScale: number; height: number; width: number };

/** The page's side margin. */
const margin = 16;
/** The type size from which the price goes under the arch. */
const largeTypeScale = 1.2;
/** What «próximo» and the space beside it need at 44 pt. */
const titleRoom = 150;

/**
 * Mi plan once the plan ended (follow-up 361): the arch, the title beside it
 * and how far both stand under the back control (`top`).
 */
export function endedPlanLayout({ fontScale, height, width }: Window) {
  if (width >= tabletMinimumWidth) {
    const shared = {
      gaps: { arch: 20, button: 26, price: 18, title: 10 },
      priceBelow: false,
      tablet: true,
    } as const;
    return width > height
      ? ({
          ...shared,
          arch: { height: 386, width: 270 },
          title: "momento-tableta",
          top: 68,
        } as const)
      : ({
          ...shared,
          arch: { height: 415, width: 290 },
          title: "momento-tableta",
          top: 166,
        } as const);
  }
  const narrow = width < 360;
  const largeType = fontScale > largeTypeScale;
  const priceBelow = narrow || largeType;
  const shared = {
    gaps: { arch: 6, button: priceBelow ? 12 : 18, price: 12, title: 6 },
    priceBelow,
    tablet: false,
  } as const;
  if (narrow) {
    return {
      ...shared,
      arch: { height: 214, width: 150 },
      title: "titulo-pagina",
      top: 16,
    } as const;
  }
  const [archWidth, archHeight] = largeType ? [190, 272] : [204, 292];
  const drawn = Math.min(archWidth, width - 2 * margin - titleRoom);
  return {
    ...shared,
    arch: { height: Math.round((archHeight * drawn) / archWidth), width: drawn },
    title: "momento",
    top: 24,
  } as const;
}
