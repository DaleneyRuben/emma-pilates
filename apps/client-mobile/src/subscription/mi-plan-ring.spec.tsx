import { render } from "@testing-library/react-native";
import { Dimensions } from "react-native";

import { MiPlanRingView, ringArc } from "./mi-plan-ring";

const hidden = { includeHiddenElements: true };
const ring = { left: 35, of: 36, words: "clases restantes" };

describe("Mi plan's ring", () => {
  afterEach(() => jest.restoreAllMocks());

  it("draws nothing without classes, a closed ring when whole, and stops short near it", () => {
    expect(ringArc(0, 36, 600, 15)).toBe(0);
    expect(ringArc(36, 36, 600, 15)).toBe(600);
    expect(ringArc(9, 36, 600, 15)).toBe(150);
    expect(ringArc(35, 36, 600, 15)).toBeCloseTo(568.3, 1);
  });

  it.each([
    [390, 208, 1.12],
    // CLI-060: on the small ring two lines of words reach the stroke.
    [320, 176, 1],
  ])("at %i pt wide measures %i", async (width, size, words) => {
    jest.spyOn(Dimensions, "get").mockReturnValue({ fontScale: 1.3, height: 844, scale: 2, width });
    const screen = await render(<MiPlanRingView ring={ring} />);

    expect(screen.getByTestId("plan-ring-track", hidden).props.cx).toBe(size / 2);
    // It never grows, so neither does its count, and its words barely do.
    expect(screen.getByText("35").props.maxFontSizeMultiplier).toBe(1);
    expect(screen.getByText("clases restantes").props.maxFontSizeMultiplier).toBe(words);
    expect(screen.getByText("de 36").props.maxFontSizeMultiplier).toBe(words);
  });
});
