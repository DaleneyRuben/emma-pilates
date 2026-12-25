import { fireEvent, render } from "@testing-library/react-native";

import { allClearPill, HomeTile } from "./home-tile";

// Redesign round 2 (E-D01, E-D01a, E-K06, stat card §6): the coordinator's
// Inicio has one tile: icon disc and optional tag on
// top, the figure in Lora 24, the label; equal heights.
describe("HomeTile", () => {
  it("draws the tag, the figure, and the label, and opens its list", async () => {
    const onPress = jest.fn();
    const screen = await render(
      <HomeTile
        figure="Bs 850"
        icon="lock"
        label="Caja de hoy"
        onPress={onPress}
        pill="Sin cerrar"
        testID="cash-close-entry"
      />,
    );

    const tile = screen.getByRole("button", { name: "Caja de hoy, Bs 850, Sin cerrar" });
    expect(tile).toHaveStyle({
      backgroundColor: "#FFFDFA",
      borderColor: "#DABDB8",
      borderRadius: 20,
      borderWidth: 1,
      minHeight: 148,
    });
    expect(screen.getByTestId("home-tile-figure")).toHaveStyle({ fontSize: 26 });
    expect(screen.getByText("Caja de hoy")).toHaveStyle({ fontSize: 14 });
    expect(screen.getByTestId("cash-close-entry-pill")).toHaveTextContent("Sin cerrar");
    await fireEvent.press(tile);
    expect(onPress).toHaveBeenCalled();
  });

  // Device round 5-20: at 320 wide «Por aprobar» does not fit beside the disc.
  it("takes the tag under the icon where it does not fit beside it", async () => {
    const screen = await render(
      <HomeTile
        figure="2"
        icon="circlePause"
        label="Pausas"
        onPress={jest.fn()}
        pill="Por aprobar"
      />,
    );

    expect(screen.getByTestId("home-tile-disc").parent).toHaveStyle({ flexWrap: "wrap" });
  });

  // Tester Android A3 (E-D01): «Días libres por aprobar» wraps, never «Días libres por aprob…».
  it("lets a long label wrap instead of cutting it", async () => {
    const screen = await render(
      <HomeTile figure="1" icon="calendar" label="Días libres por aprobar" onPress={jest.fn()} />,
    );

    expect(screen.getByText("Días libres por aprobar")).not.toHaveProp("numberOfLines");
  });

  it("goes without a tag, as the coordinator's «Pausas»", async () => {
    const screen = await render(
      <HomeTile figure="0" icon="circlePause" label="Pausas" onPress={jest.fn()} />,
    );

    expect(screen.getByRole("button", { name: "Pausas, 0" })).toBeOnTheScreen();
    expect(screen.queryByTestId("exception-pill")).toBeNull();
  });

  it("says «Al día» for nothing pending", () => {
    expect(allClearPill).toBe("Al día");
  });
});
