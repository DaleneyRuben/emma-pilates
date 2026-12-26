import { render } from "@testing-library/react-native";
import { Dimensions } from "react-native";

import { ClassCardFigure } from "./class-card-figure";

const hidden = { includeHiddenElements: true } as const;

// C04 and 03T: whole at the card's right end, never cut by it.
describe("The class drawing on a rose card", () => {
  afterEach(() => jest.restoreAllMocks());

  it.each([
    ["on a phone", 390, 844, false, { height: 88, right: -1, top: 15, width: 127 }],
    ["alone on an upright tablet", 834, 1194, false, { height: 88, width: 127 }],
    ["in an upright tablet's panel", 834, 1194, true, { height: 77, width: 110 }],
    ["in a lying tablet's panel", 1280, 800, true, { height: 88, width: 127 }],
  ] as const)("has the board's size %s", async (_, width, height, panel, style) => {
    jest.spyOn(Dimensions, "get").mockReturnValue({ fontScale: 1, height, scale: 2, width });
    const screen = await render(<ClassCardFigure panel={panel} source={1} testID="figure" />);

    expect(screen.getByTestId("figure", hidden)).toHaveStyle(style);
  });
});
