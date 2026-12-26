import { render } from "@testing-library/react-native";
import { StyleSheet } from "react-native";

import { Chevron } from "./chevron";

const hidden = { includeHiddenElements: true };

// MOB-041: the frames end every tappable row in one 19 pt chevron: Palo de
// rosa on cards and lists (02, 16, S16), Icono tenue on the Perfil menus (18,
// S23), and a 16 pt Texto tenue one pointing down on the Branch picker.
describe("Chevron", () => {
  it("points right in Palo de rosa at 16 pt by default", async () => {
    const screen = await render(<Chevron />);

    const icon = screen.getByTestId("chevron", hidden);
    expect(icon).toHaveProp("stroke", "#4A4A4A");
    expect(icon).toHaveProp("strokeWidth", 1.7);
    expect(icon).toHaveProp("width", 16);
    expect(icon).toHaveProp("height", 16);
    expect(screen.getByTestId("chevron-right", hidden)).toHaveProp("d", "M9.5 5 16.5 12 9.5 19");
  });

  it("takes the quiet tone of the Perfil menu rows", async () => {
    const screen = await render(<Chevron tone="quiet" />);

    expect(screen.getByTestId("chevron", hidden)).toHaveProp("stroke", "#4A4A4A");
  });

  it("points down or up in Texto tenue at 16 pt for the Branch picker", async () => {
    const screen = await render(
      <>
        <Chevron direction="down" size={16} testID="closed" tone="muted" />
        <Chevron direction="up" size={16} testID="open" tone="muted" />
      </>,
    );

    const closed = screen.getByTestId("closed", hidden);
    expect(closed).toHaveProp("stroke", "#4A4A4A");
    expect(closed).toHaveProp("width", 16);
    expect(screen.getByTestId("closed-down", hidden)).toHaveProp("d", "M6 9.5 12 15.5 18 9.5");
    expect(screen.getByTestId("open-up", hidden)).toHaveProp("d", "M6 14.5 12 8.5 18 14.5");
  });

  it("stays hidden from screen readers", async () => {
    const screen = await render(<Chevron />);

    expect(screen.getByTestId("chevron", hidden)).toHaveProp("accessibilityElementsHidden", true);
  });

  // 344u: the arrow's drawing ends before its box does. In a row between
  // lines that much of the box goes past the line, so the tip meets its end.
  it.each([
    ["right", 16, 1.5, -4.5],
    ["right", 18, 1.7, -4.99],
    ["down", 16, 1.5, -3.5],
    ["up", 16, 1.5, -3.5],
  ] as const)(
    "ends its %s tip with the row when flush",
    async (direction, size, strokeWidth, margin) => {
      const screen = await render(
        <Chevron direction={direction} flush size={size} strokeWidth={strokeWidth} />,
      );

      const style = StyleSheet.flatten(screen.getByTestId("chevron", hidden).props.style);
      expect(style.marginRight).toBeCloseTo(margin, 1);
    },
  );

  it("keeps its whole box elsewhere", async () => {
    const screen = await render(<Chevron />);

    const style = StyleSheet.flatten(screen.getByTestId("chevron", hidden).props.style);
    expect(style?.marginRight).toBeUndefined();
  });
});
