import { fireEvent, render } from "@testing-library/react-native";

import { allClearPill, HomeTile } from "./home-tile";

// Redesign round 2 (E-D01, E-D01a, E-K06, stat card §6): the administrator's
// and the coordinator's Inicio share one tile: icon disc and optional tag on
// top, the figure in Lora 24, the label, an optional sub-line; equal heights.
describe("HomeTile", () => {
  it("draws the tag, the figure, the label and the sub-line, and opens its list", async () => {
    const onPress = jest.fn();
    const screen = await render(
      <HomeTile
        figure="Bs 850"
        icon="lock"
        label="Caja de hoy"
        onPress={onPress}
        pill="Sin cerrar"
        sub="Esperado"
        testID="cash-close-entry"
      />,
    );

    const tile = screen.getByRole("button", { name: "Caja de hoy, Bs 850, Sin cerrar, Esperado" });
    expect(tile).toHaveStyle({
      backgroundColor: "#FFFDFA",
      borderColor: "#DABDB8",
      borderRadius: 20,
      borderWidth: 1,
      minHeight: 148,
    });
    expect(screen.getByTestId("home-tile-figure")).toHaveStyle({ fontSize: 26 });
    expect(screen.getByText("Caja de hoy")).toHaveStyle({ fontSize: 14 });
    expect(screen.getByText("Esperado")).toHaveStyle({ fontSize: 14 });
    expect(screen.getByTestId("cash-close-entry-pill")).toHaveTextContent("Sin cerrar");
    await fireEvent.press(tile);
    expect(onPress).toHaveBeenCalled();
  });

  // Tester Android A3 (E-D01): «Días libres por aprobar» wraps, never «Días libres por aprob…».
  it("lets a long label wrap instead of cutting it", async () => {
    const screen = await render(
      <HomeTile figure="1" icon="calendar" label="Días libres por aprobar" onPress={jest.fn()} />,
    );

    expect(screen.getByText("Días libres por aprobar")).not.toHaveProp("numberOfLines");
  });

  it("goes without a tag or sub-line, as the coordinator's «Congelamientos»", async () => {
    const screen = await render(
      <HomeTile figure="0" icon="snowflake" label="Congelamientos" onPress={jest.fn()} />,
    );

    expect(screen.getByRole("button", { name: "Congelamientos, 0" })).toBeOnTheScreen();
    expect(screen.queryByTestId("exception-pill")).toBeNull();
  });

  it("says «Al día» for nothing pending", () => {
    expect(allClearPill).toBe("Al día");
  });
});
