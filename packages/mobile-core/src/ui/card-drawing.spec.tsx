import { act, fireEvent, render } from "@testing-library/react-native";
import { Dimensions } from "react-native";

import { drawingBox } from "./card-drawing";
import { illustrations } from "./illustrations";
import { MainCard } from "./main-card";

const hidden = { includeHiddenElements: true } as const;
const reformer = 760 / 261;
const window = Dimensions.get("window");

async function typeAt(fontScale: number) {
  await act(() => Dimensions.set({ window: { ...window, fontScale, width: 390 } }));
}

async function measured(titleWidth: number) {
  const screen = await render(
    <MainCard
      figure={{ source: illustrations.reformerWhite }}
      link={{ label: "Ver mi reserva", onPress: jest.fn() }}
      testID="hero"
      title="09:00 · Reformer Pilates"
    />,
  );
  await fireEvent(screen.getByTestId("hero"), "layout", {
    nativeEvent: { layout: { height: 190, width: 358, x: 0, y: 0 } },
  });
  const title = screen.getByText("09:00 · Reformer Pilates");
  await fireEvent(title.parent ?? title, "layout", {
    nativeEvent: { layout: { height: 80, width: 230, x: 20, y: 20 } },
  });
  await fireEvent(title, "textLayout", {
    nativeEvent: { lines: [{ text: "09:00 · Reformer Pilates", width: titleWidth }] },
  });
  return screen;
}

// Rule R06 (owner, 2027-01-01): whole, never across the words, gone where it does not fit.
describe("a class card's drawing", () => {
  afterEach(async () => {
    await act(() => Dimensions.set({ window }));
  });

  it("stands beside short words and under long ones", () => {
    const at = (right: number) =>
      drawingBox({
        aspect: reformer,
        card: { height: 190, width: 358 },
        edge: 0,
        foot: 44,
        top: 16,
        words: { bottom: 100, right, top: 20 },
      });

    // Beside them it reaches up to 12 points from the words.
    expect(at(170)).toEqual({ bottom: 44, height: 60, right: 0, width: 176 });
    // 46 points under them, over the link.
    expect(at(300)).toEqual({ bottom: 44, height: 46, right: 0, width: 133 });
  });

  it("is not drawn under 88 points", () => {
    expect(
      drawingBox({
        aspect: reformer,
        card: { height: 120, width: 288 },
        edge: 0,
        foot: 44,
        top: 16,
        words: { bottom: 70, right: 260, top: 20 },
      }),
    ).toBeNull();
  });

  it("is placed by the card and hidden from a screen reader", async () => {
    await typeAt(1);
    const figure = (await measured(260)).getByTestId("hero-figure", hidden);

    expect(figure).toHaveStyle({ bottom: 44, position: "absolute", right: 0, width: 133 });
    expect(figure).toHaveProp("accessibilityElementsHidden", true);
  });

  it("leaves the card with the phone's large type", async () => {
    await typeAt(1.3);

    expect((await measured(150)).queryByTestId("hero-figure", hidden)).toBeNull();
  });

  // Review of PR #489: a line that leaves the card gives its room back.
  it("grows back when a long line leaves the card", async () => {
    await typeAt(1);
    const card = (lines: { text: string }[]) => (
      <MainCard
        figure={{ source: illustrations.reformerWhite }}
        lines={lines}
        testID="hero"
        title="09:00"
      />
    );
    const screen = await render(card([{ text: "Sucursal Equipetrol" }]));
    await fireEvent(screen.getByTestId("hero"), "layout", {
      nativeEvent: { layout: { height: 110, width: 358, x: 0, y: 0 } },
    });
    const title = screen.getByText("09:00");
    await fireEvent(title.parent ?? title, "layout", {
      nativeEvent: { layout: { height: 70, width: 230, x: 20, y: 20 } },
    });
    await fireEvent(title, "textLayout", { nativeEvent: { lines: [{ width: 60 }] } });
    await fireEvent(screen.getByText("Sucursal Equipetrol"), "textLayout", {
      nativeEvent: { lines: [{ width: 300 }] },
    });
    expect(screen.queryByTestId("hero-figure", hidden)).toBeNull();

    await screen.rerender(card([]));
    expect(screen.getByTestId("hero-figure", hidden)).toBeTruthy();
  });
});
