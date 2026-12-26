import { maxTextScale, textVariants } from "./type-scale";

/** How wide Fira Sans sets each letter over its size: the wider of a closed and an open tab's face. */
const letterWidths: readonly (readonly [letters: string, width: number])[] = [
  [" ", 0.25],
  ["ijI", 0.29],
  ["l", 0.3],
  ["f", 0.36],
  ["t", 0.38],
  ["r", 0.4],
  ["z", 0.46],
  ["cs", 0.48],
  ["vx", 0.51],
  ["y", 0.52],
  ["agk", 0.55],
  ["e", 0.56],
  ["u", 0.58],
  ["hno", 0.59],
  ["bdpq", 0.6],
  ["w", 0.75],
  ["M", 0.78],
  ["m", 0.85],
];
/** The other capitals, accents and the rest: as wide as an «H». */
const otherWidth = 0.67;

const letterWidth = (letter: string) =>
  letterWidths.find(([letters]) => letters.includes(letter))?.[1] ?? otherWidth;

/** What `titles` take side by side at the normal text size. */
const labelsWidth = (titles: readonly string[]) =>
  [...titles.join("")].reduce((width, letter) => width + letterWidth(letter), 0) *
  textVariants.pestana.fontSize;

/**
 * How far the tabs' names may grow with the phone's text size for all of them
 * to read whole in `room`, the same for every tab (tester 5-10, 5-21). Never
 * under the normal size, and never over what any other text grows.
 */
export function tabLabelScale(titles: readonly string[], room: number): number {
  // One pixel each: Android rounds every name up.
  const fits = (room - titles.length) / labelsWidth(titles);
  return Math.min(Math.max(Math.floor(fits * 100) / 100, 1), maxTextScale);
}
