import { spacing } from "./tokens";

/** The system's small spinner, and the 16 pt ring the board draws (C04y). */
export const spinnerBox = 20;
const ring = 16;

/** What the group may take of the button's own padding, 8 pt at least, each side. */
const intoPadding = spacing.smd;

/**
 * Where the spinner stands beside the words (C04y, audit 1-20). The words keep
 * the box they had, so the button never grows and no line breaks: they only
 * slide, and the pair shrinks a little when a full line leaves it no room.
 * An icon gives its place to the spinner instead.
 */
export function busyLabelLayout({
  iconSize,
  textWidth,
  width,
}: {
  /** 0 without an icon. */
  iconSize: number;
  /** The widest line of the words. */
  textWidth: number;
  /** The label's box inside the button's padding. */
  width: number;
}): { scale: number; shift: number; spinnerLeft: number } {
  const lead = (iconSize === 0 ? ring : iconSize) + spacing.sm;
  const group = lead + textWidth;
  if (iconSize > 0) {
    const iconCentre = Math.max(0, (width - group) / 2) + iconSize / 2;
    return { scale: 1, shift: 0, spinnerLeft: iconCentre - spinnerBox / 2 };
  }
  const scale = Math.min(1, (width + 2 * intoPadding) / group);
  const ringCentre = width / 2 - (scale * group) / 2 + (scale * ring) / 2;
  return { scale, shift: (scale * lead) / 2, spinnerLeft: ringCentre - spinnerBox / 2 };
}
