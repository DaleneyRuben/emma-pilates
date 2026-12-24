import { fireEvent, render, within } from "@testing-library/react-native";
import { Dimensions, StyleSheet } from "react-native";

import { BrandToast } from "./brand-toast";
import { InsideTabBar, Screen } from "./screen";
import { UndoToast } from "./undo-toast";

const bottomOf = (element: { props: { style?: unknown } }) =>
  (StyleSheet.flatten(element.props.style as object) as { bottom?: number }).bottom;

// Boards E-C20T and E-K08T: a notice raised in a panel beside a list stands on
// the whole screen, 460 wide and centred, right over the floating tab bar.
describe("A notice inside a nested Screen", () => {
  const panel = (notice: React.ReactNode) => (
    <InsideTabBar>
      <Screen testID="outer">
        <Screen testID="inner">{notice}</Screen>
      </Screen>
    </InsideTabBar>
  );

  it("is drawn by the outer screen, centred over the tab bar", async () => {
    const onClose = jest.fn();
    const screen = await render(
      panel(<BrandToast onClose={onClose} testID="toast" title="Le avisamos a Sofía." />),
    );

    expect(within(screen.getByTestId("inner")).queryByTestId("toast")).toBeNull();
    const layer = within(screen.getByTestId("outer")).getByTestId("notice-layer");
    // From side to side of the screen, whatever padding the screen has: a
    // percentage would be read inside that padding (iPad, 2026-12-23).
    expect(layer).toHaveStyle({ alignItems: "center", left: 0, position: "absolute", right: 0 });
    // 460 of notice and the 16 it keeps at each side.
    expect(within(layer).getByTestId("notice-column")).toHaveStyle({ width: 492 });
    expect(bottomOf(within(layer).getByTestId("toast"))).toBe(22 + 68 + 16);

    await fireEvent.press(screen.getByRole("button", { name: "Cerrar aviso" }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("follows the notice's words and leaves with it", async () => {
    const screen = await render(panel(<BrandToast brief title="Uno" />));
    await screen.rerender(panel(<BrandToast brief title="Dos" />));
    expect(screen.queryByText("Uno")).toBeNull();
    expect(screen.getByText("Dos")).toBeOnTheScreen();

    await screen.rerender(panel(null));
    expect(screen.queryByText("Dos")).toBeNull();
    expect(screen.queryByTestId("notice-layer")).toBeNull();
  });

  it("lifts a notice with an action too", async () => {
    const onAction = jest.fn();
    const screen = await render(
      panel(<UndoToast onAction={onAction} onExpire={jest.fn()} title="Contacto anotado" />),
    );

    const layer = within(screen.getByTestId("notice-layer"));
    await fireEvent.press(layer.getByRole("button", { name: "Deshacer" }));
    expect(onAction).toHaveBeenCalledTimes(1);
  });

  // E-D39T: a notice under a panel's title stays in the panel, in its column.
  it("leaves an inline notice in its panel", async () => {
    const screen = await render(
      panel(<BrandToast brief inline testID="toast" title="Confirmaste el pago de Sofía" />),
    );

    const toast = within(screen.getByTestId("inner")).getByTestId("toast");
    expect(toast).toHaveStyle({ bottom: 0, left: 0, position: "relative", right: 0 });
    expect(screen.queryByTestId("notice-layer")).toBeNull();
  });

  it("stays where it is on a screen of its own", async () => {
    const screen = await render(
      <Screen>
        <BrandToast brief testID="toast" title="Celular guardado" />
      </Screen>,
    );

    expect(screen.getByTestId("toast")).toHaveStyle({ left: 16, right: 16 });
    expect(screen.queryByTestId("notice-layer")).toBeNull();
  });

  // 1-46 (05Tj): from side to side it was 1162 wide on an iPad.
  it("stands 460 wide and centred on a tablet's own screen", async () => {
    jest
      .spyOn(Dimensions, "get")
      .mockReturnValue({ fontScale: 1, height: 1194, scale: 2, width: 834 });
    const screen = await render(
      <Screen>
        <BrandToast onClose={jest.fn()} testID="toast" title="Reserva confirmada" />
      </Screen>,
    );

    const layer = within(screen.getByTestId("notice-layer"));
    expect(layer.getByTestId("notice-column")).toHaveStyle({ width: 492 });
    expect(layer.getByTestId("toast")).toHaveStyle({ left: 16, right: 16 });
    jest.restoreAllMocks();
  });
});
