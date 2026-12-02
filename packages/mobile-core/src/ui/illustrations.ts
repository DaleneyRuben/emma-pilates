import cobra from "../../assets/ill/cobra.png";
import cobraThumb from "../../assets/ill/cobra_t.png";
import hojas from "../../assets/ill/hojas.png";
import plank from "../../assets/ill/plank.png";
import plankThumb from "../../assets/ill/plank_t.png";
import rama from "../../assets/ill/rama.png";
import reformer from "../../assets/ill/reformer.png";
import reformerThumb from "../../assets/ill/reformer_t.png";
import side from "../../assets/ill/side.png";
import sideThumb from "../../assets/ill/side_t.png";

/**
 * The designer's pilates drawings (redesign, option 3), copied from
 * `design/system/ill/`. The `Thumb` files carry a heavier stroke so the figure
 * still reads inside a 48 pt disc.
 */
export const illustrations = {
  cobra,
  cobraThumb,
  hojas,
  plank,
  plankThumb,
  rama,
  reformer,
  reformerThumb,
  side,
  sideThumb,
} as const;

/** Each file's width over its height, to size it from one side. */
export const illustrationAspect = {
  cobra: 900 / 455,
  plank: 640 / 597,
  rama: 360 / 642,
  reformer: 760 / 261,
  side: 560 / 383,
} as const;

type Thumbnail = { height: number; source: number; width: number };

// [first word, file, width inside the 48 pt disc, the file's width over its
// height] (kit `parts.cjs` ILL; the `_t` files are 320 wide).
const thumbnails: readonly [string, number, number, number][] = [
  ["Mat", cobraThumb, 58, 320 / 162],
  ["Reformer", reformerThumb, 62, 320 / 110],
  ["Cadillac", plankThumb, 38, 320 / 298],
];
const fallback: Thumbnail = { height: 46 / (320 / 219), source: sideThumb, width: 46 };

/** The figure of a class type; a type outside the three uses the side stretch. */
export function classThumbnail(classType: string): Thumbnail {
  const found = thumbnails.find(([prefix]) => classType.startsWith(prefix));
  return found ? { height: found[2] / found[3], source: found[1], width: found[2] } : fallback;
}
