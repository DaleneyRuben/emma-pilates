import { illustrations } from "@pilates/mobile-core";
import { fireEvent, render } from "@testing-library/react-native";
import { Dimensions } from "react-native";

import { CardFigure } from "./card-figure";

const open = async (source: number, fontScale = 1) => {
  jest.spyOn(Dimensions, "get").mockReturnValue({ width: 390, height: 844, scale: 3, fontScale });
  return render(<CardFigure source={source} testID="figure" />);
};
const hidden = { includeHiddenElements: true };

// R06 (owner, 2027-01-01).
describe("CardFigure", () => {
  afterEach(() => jest.restoreAllMocks());

  it("stands whole in the room beside the words, never over them", async () => {
    const screen = await open(illustrations.sideWhite);

    expect(screen.getByTestId("figure-room")).toHaveStyle({ flex: 1 });
    expect(screen.getByTestId("figure", hidden)).not.toHaveStyle({ position: "absolute" });
    expect(screen.getByTestId("figure-room")).not.toHaveStyle({ marginRight: -20 });
  });

  it("ends the reformer at the card's edge", async () => {
    const screen = await open(illustrations.reformerWhite);

    expect(screen.getByTestId("figure-room")).toHaveStyle({ marginRight: -20 });
  });

  it("leaves where the words leave it no room", async () => {
    const screen = await open(illustrations.reformerWhite);

    await fireEvent(screen.getByTestId("figure-room"), "layout", {
      nativeEvent: { layout: { width: 40, height: 56, x: 0, y: 0 } },
    });
    expect(screen.queryByTestId("figure", hidden)).toBeNull();

    await fireEvent(screen.getByTestId("figure-room"), "layout", {
      nativeEvent: { layout: { width: 90, height: 56, x: 0, y: 0 } },
    });
    expect(screen.getByTestId("figure", hidden)).toBeOnTheScreen();
  });

  // Device round, E-H12: a height worked out from «100%» stretched the whole card.
  it("has its size in points, smaller in a narrow room", async () => {
    const screen = await open(illustrations.reformerWhite);
    const room = async (width: number) =>
      fireEvent(screen.getByTestId("figure-room"), "layout", {
        nativeEvent: { layout: { width, height: 56, x: 0, y: 0 } },
      });
    const figure = () => screen.getByTestId("figure", hidden);

    expect(figure()).toHaveStyle({ height: 52, opacity: 0, width: 150 });
    await room(200);
    expect(figure()).toHaveStyle({ height: 52, opacity: 0.9, width: 150 });
    await room(76);
    expect(figure()).toHaveStyle({ height: 26, width: 76 });
  });

  it("leaves with large type", async () => {
    const screen = await open(illustrations.reformerWhite, 1.3);

    expect(screen.queryByTestId("figure", hidden)).toBeNull();
  });
});
