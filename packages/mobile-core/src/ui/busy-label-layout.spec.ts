import { busyLabelLayout, spinnerBox } from "./busy-label-layout";

const drawn = (width: number, textWidth: number) => {
  const { scale, shift, spinnerLeft } = busyLabelLayout({ iconSize: 0, textWidth, width });
  const ringLeft = spinnerLeft + spinnerBox / 2 - 8 * scale;
  const wordsLeft = width / 2 + shift - (textWidth * scale) / 2;
  return { ringLeft, scale, wordsLeft, wordsRight: wordsLeft + textWidth * scale };
};

describe("busyLabelLayout", () => {
  it("centres the ring and the words, 8 apart", () => {
    const { ringLeft, scale, wordsLeft, wordsRight } = drawn(326, 170);
    expect(scale).toBe(1);
    expect(wordsLeft - (ringLeft + 16)).toBe(8);
    expect(ringLeft).toBe(326 - wordsRight);
  });

  // The narrowest phone, or large text: a line as wide as the button's inside.
  it.each([120, 256])("keeps a full line of %i inside the button's padding", (width) => {
    const { ringLeft, scale, wordsLeft, wordsRight } = drawn(width, width);
    expect(scale).toBeLessThan(1);
    expect(scale).toBeGreaterThan(0.9);
    expect(ringLeft).toBeGreaterThanOrEqual(-6.001);
    expect(wordsRight).toBeLessThanOrEqual(width + 6.001);
    expect(wordsLeft).toBeGreaterThan(ringLeft + 16 * scale);
  });

  it("puts the spinner where the icon was, the words still", () => {
    expect(busyLabelLayout({ iconSize: 18, textWidth: 100, width: 200 })).toEqual({
      scale: 1,
      shift: 0,
      spinnerLeft: 36,
    });
  });
});
