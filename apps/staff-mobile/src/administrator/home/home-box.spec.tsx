import { fireEvent, render } from "@testing-library/react-native";
import { Dimensions } from "react-native";

import { HomeBox } from "./home-box";

const hidden = { includeHiddenElements: true };
const window = (width: number, fontScale = 1) =>
  jest.spyOn(Dimensions, "get").mockReturnValue({ width, height: 844, scale: 2, fontScale });

const amount = (figure: string) => (
  <HomeBox
    icon="money"
    label="Sueldos"
    onPress={jest.fn()}
    state={{ figure, kind: "waiting", sub: "9 por pagar" }}
    testID="box"
  />
);

const layout = (width: number) => ({ nativeEvent: { layout: { width } } });

// 8D (owner, 2026-12-24), boards 08-telefono and 08-casos.
describe("HomeBox", () => {
  afterEach(() => jest.restoreAllMocks());

  it("leaves the icon out when the amount does not fit beside it", async () => {
    window(390);
    const screen = await render(amount("Bs 12.480,50"));
    await fireEvent(screen.getByTestId("box"), "layout", layout(175));
    await fireEvent(screen.getByTestId("box-figure"), "layout", layout(105));
    expect(screen.getByTestId("home-box-disc", hidden)).toBeOnTheScreen();

    // STB-034: while it fits, the amount keeps the size of every other figure.
    expect(screen.getByTestId("box-figure")).toHaveProp("adjustsFontSizeToFit", false);

    await fireEvent(screen.getByTestId("box-figure"), "layout", layout(149));
    expect(screen.queryByTestId("home-box-disc", hidden)).toBeNull();
    // Never «Bs 12.48…».
    expect(screen.getByTestId("box-figure")).toHaveProp("adjustsFontSizeToFit", true);
  });

  it("leaves it out with large letters", async () => {
    window(390, 1.3);
    const screen = await render(amount("Bs 850"));

    expect(screen.queryByTestId("home-box-disc", hidden)).toBeNull();
  });

  it("keeps the icon of what is up to date with large letters", async () => {
    window(390, 1.3);
    const screen = await render(
      <HomeBox
        icon="tool"
        label="Fallas"
        onPress={jest.fn()}
        state={{ kind: "calm", words: "Al día" }}
        testID="box"
      />,
    );

    expect(screen.getByTestId("home-box-disc", hidden)).toHaveStyle({ height: 32, width: 32 });
    expect(screen.getByTestId("glyph-check", hidden)).toBeOnTheScreen();
  });

  it("is smaller on a phone of 320", async () => {
    window(320);
    const screen = await render(amount("Bs 850"));

    expect(screen.getByTestId("box-figure")).toHaveStyle({ fontSize: 20 });
    expect(screen.getByTestId("home-box-disc", hidden)).toHaveStyle({ height: 28 });
  });

  it("shows a dash without a check for what it could not read", async () => {
    window(390);
    const screen = await render(
      <HomeBox
        icon="tool"
        label="Fallas"
        onPress={jest.fn()}
        state={{ kind: "unknown" }}
        testID="box"
      />,
    );

    expect(screen.getByRole("button", { name: "Fallas, —" })).toBeOnTheScreen();
    expect(screen.queryByTestId("glyph-check", hidden)).toBeNull();
  });
});
