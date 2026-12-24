import cobra from "../../assets/ill/cobra.png";
import cobraThumb from "../../assets/ill/cobra_t.png";
import cobraWhite from "../../assets/ill/cobra_w.png";
import friend from "../../assets/ill/friend.png";
import friends from "../../assets/ill/friends.png";
import hojas from "../../assets/ill/hojas.png";
import plank from "../../assets/ill/plank.png";
import plankThumb from "../../assets/ill/plank_t.png";
import plankWhite from "../../assets/ill/plank_w.png";
import rama from "../../assets/ill/rama.png";
import reformer from "../../assets/ill/reformer.png";
import reformerThumb from "../../assets/ill/reformer_t.png";
import reformerWhite from "../../assets/ill/reformer_w.png";
import side from "../../assets/ill/side.png";
import sideThumb from "../../assets/ill/side_t.png";
import sideWhite from "../../assets/ill/side_w.png";

/**
 * The designer's pilates drawings (redesign, option 3), copied from
 * `design/system/ill/`. The `Thumb` files carry a heavier stroke so the figure
 * still reads inside a 48 pt disc.
 */
export const illustrations = {
  cobra,
  cobraThumb,
  /** The `_w` drawings are white lines, for the rosa profundo main card. */
  cobraWhite,
  /** The friend on the left of `friends`, alone, for «Elige tu plan». */
  friend,
  /** Two friends facing each other in the cobra, for «Invita a una amiga». */
  friends,
  hojas,
  plank,
  plankThumb,
  plankWhite,
  rama,
  reformer,
  reformerThumb,
  reformerWhite,
  side,
  sideThumb,
  sideWhite,
} as const;

/** Each file's width over its height, to size it from one side. */
export const illustrationAspect = {
  cobra: 900 / 455,
  friend: 1480 / 910,
  friends: 2960 / 910,
  plank: 640 / 597,
  rama: 360 / 642,
  reformer: 760 / 261,
  /** The whole side stretch, figure and reformer, tight (`side_w`; item 5b). */
  side: 600 / 417,
  /**
   * `side.png`: the same drawing padded so that, drawn centred and a little
   * wider than its disc (150 in 148), the whole figure shows inside it.
   */
  sideInDisc: 708 / 608,
} as const;

type Thumbnail = { height: number; source: number; width: number };

// [first word, file, width inside the 48 pt disc, the file's width over its
// height] (kit `parts.cjs` ILL).
const thumbnails: readonly [string, number, number, number][] = [
  ["Mat", cobraThumb, 58, 320 / 162],
  ["Reformer", reformerThumb, 62, 320 / 110],
  ["Cadillac", plankThumb, 38, 320 / 298],
];
// `side_t.png` is padded as `side.png` is, so at 46 pt the whole figure fits the disc.
const fallback: Thumbnail = { height: 46 / (363 / 330), source: sideThumb, width: 46 };

/** The figure of a class type; a type outside the three uses the side stretch. */
export function classThumbnail(classType: string): Thumbnail {
  const found = thumbnails.find(([prefix]) => classType.startsWith(prefix));
  return found ? { height: found[2] / found[3], source: found[1], width: found[2] } : fallback;
}

const whiteFigures: readonly [string, number][] = [
  ["Mat", cobraWhite],
  ["Reformer", reformerWhite],
  ["Cadillac", plankWhite],
];

/** A class type's white drawing for the main card; the side stretch for any other type. */
export function classFigureWhite(classType: string): number {
  return whiteFigures.find(([prefix]) => classType.startsWith(prefix))?.[1] ?? sideWhite;
}
