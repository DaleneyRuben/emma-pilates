import { tabletMinimumWidth } from "@pilates/mobile-core";

type Window = { fontScale: number; height: number; width: number };

/** The page's side margin. */
const margin = 16;
/** The type size from which the price goes under the block. */
const largeTypeScale = 1.2;
/** What «próximo» and the space beside it need at 44 pt. */
const titleRoom = 150;
/** What «próximo» takes at 64 pt, and that with what its last letter needs. */
const tabletWord = { drawn: 204, room: 210 };
/** What the two columns of a lying tablet leave out: the margins and the space between them. */
const columnsMargin = 216;

/** The ball's side and its top, in a block 292 pt high as the 390 pt board's. */
function ballIn(blockHeight: number) {
  const scale = blockHeight / 292;
  return { height: 216 * scale, right: 0, top: 52 * scale, width: 216 * scale };
}

/** Beside another column the ball shrinks around its middle, so that no word breaks. */
function lyingBlock(width: number) {
  const column = (width - columnsMargin) / 2;
  const whole = ballIn(386);
  const side = Math.min(whole.width, column - tabletWord.drawn);
  return {
    block: { height: 386, room: Math.min(270, column - tabletWord.room - 20) },
    drawing: { height: side, right: 0, top: whole.top + (whole.height - side) / 2, width: side },
  };
}

/**
 * Mi plan once the plan ended (follow-ups 361, 380 and 383): the block that holds
 * the title and the ball on its mat, the room the ball takes at its right, and
 * how far it stands under the back control (`top`).
 */
export function endedPlanLayout({ fontScale, height, width }: Window) {
  if (width >= tabletMinimumWidth) {
    const shared = {
      gaps: { drawing: 20, button: 26, price: 18, title: 10 },
      priceBelow: false,
      tablet: true,
    } as const;
    return width > height
      ? ({
          ...shared,
          ...lyingBlock(width),
          title: "momento-tableta",
          top: 68,
        } as const)
      : ({
          ...shared,
          block: { height: 415, room: 290 },
          drawing: ballIn(415),
          title: "momento-tableta",
          top: 166,
        } as const);
  }
  const narrow = width < 360;
  const largeType = fontScale > largeTypeScale;
  const priceBelow = narrow || largeType;
  const shared = {
    gaps: { drawing: 6, button: priceBelow ? 12 : 18, price: 12, title: 6 },
    priceBelow,
    tablet: false,
  } as const;
  if (narrow) {
    return {
      ...shared,
      block: { height: 214, room: 150 },
      drawing: ballIn(214),
      title: "titulo-pagina",
      top: 16,
    } as const;
  }
  const [sheetRoom, sheetHeight] = largeType ? [190, 272] : [204, 292];
  const room = Math.min(sheetRoom, width - 2 * margin - titleRoom);
  const blockHeight = Math.round((sheetHeight * room) / sheetRoom);
  return {
    ...shared,
    block: { height: blockHeight, room },
    drawing: ballIn(blockHeight),
    title: "momento",
    top: 24,
  } as const;
}
