/** The longest second line that still fits the narrowest phone with large type. */
const longestTail = 26;

/**
 * A centred line that, if it wraps, breaks near its middle, as the boards
 * draw it, instead of leaving its last word alone (follow-up 360). Its second
 * half is tied with no-break spaces, so say the plain text to screen readers.
 */
export function balancedText(text: string): string {
  const middle = text.length / 2;
  const spaces = [...text.matchAll(/ /g)].map(({ index }) => index);
  const [cut] = [...spaces].sort((a, b) => Math.abs(a - middle) - Math.abs(b - middle));
  if (cut === undefined || text.length - cut - 1 > longestTail) return text;
  return text.slice(0, cut + 1) + text.slice(cut + 1).replaceAll(" ", "\u00a0");
}
