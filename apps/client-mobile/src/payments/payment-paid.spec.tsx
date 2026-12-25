import { fireEvent, render as renderNative, within } from "@testing-library/react-native";
import { illustrations, WideScreens } from "@pilates/mobile-core";
import type { ReactElement } from "react";
import { Dimensions, StyleSheet } from "react-native";
import { SafeAreaInsetsContext } from "react-native-safe-area-context";

import { PaymentPaidScreen } from "./payment-paid";

const hidden = { includeHiddenElements: true };

const phone = { fontScale: 1, height: 844, scale: 3, width: 390 };
beforeEach(() => {
  jest.spyOn(Dimensions, "get").mockReturnValue(phone);
});
afterEach(() => jest.restoreAllMocks());

const render = (screen: ReactElement) =>
  renderNative(
    <SafeAreaInsetsContext.Provider value={{ bottom: 34, left: 0, right: 0, top: 47 }}>
      {screen}
    </SafeAreaInsetsContext.Provider>,
  );

const base = {
  onBook: jest.fn(),
  onHome: jest.fn(),
  planName: "Trimestral 36 clases",
};

// «¡Pago confirmado!» (follow-up 360, C11b): she celebrates over the plan.
describe("PaymentPaidScreen", () => {
  it("celebrates with the figure, the title, the plan and its end", async () => {
    const screen = await render(
      <PaymentPaidScreen {...base} endsOn="2027-02-24" lines={["Tu plan ya está activo."]} />,
    );

    expect(screen.getByRole("header", { name: "¡Pago confirmado!" })).toHaveStyle({ fontSize: 50 });
    expect(screen.getByTestId("paid-figure", hidden)).toHaveProp("source", illustrations.leg);
    expect(screen.getByTestId("paid-circle", hidden)).toBeTruthy();
    expect(screen.getAllByTestId("paid-dot", hidden)).toHaveLength(9);
    expect(screen.getByText("Tu plan ya está activo.")).toBeOnTheScreen();
    const plan = within(screen.getByTestId("paid-plan"));
    expect(plan.getByText("Trimestral 36 clases")).toHaveStyle({ fontSize: 32 });
    expect(plan.getByText("Vence: mié 24 feb")).toBeOnTheScreen();
    expect(screen.getByTestId("ground-decoration-rama", hidden)).toBeTruthy();
  });

  it("hides the drawing from screen readers", async () => {
    const screen = await render(
      <PaymentPaidScreen {...base} lines={["Tu plan ya está activo."]} />,
    );
    expect(screen.queryByTestId("paid-figure")).toBeNull();
  });

  it("says no end when it does not know it", async () => {
    const screen = await render(
      <PaymentPaidScreen {...base} lines={["Tu plan ya está activo."]} />,
    );
    expect(screen.queryByText(/^Vence/)).toBeNull();
  });

  it("books as the solid action and goes home as a link", async () => {
    const onBook = jest.fn();
    const onHome = jest.fn();
    const screen = await render(
      <PaymentPaidScreen
        {...base}
        lines={["Tu plan ya está activo."]}
        onBook={onBook}
        onHome={onHome}
      />,
    );

    await fireEvent.press(screen.getByRole("button", { name: "Reservar una clase" }));
    await fireEvent.press(screen.getByRole("button", { name: "Ir al inicio" }));
    expect(onBook).toHaveBeenCalledTimes(1);
    expect(onHome).toHaveBeenCalledTimes(1);
  });

  it("offers only «Listo» while there is no class to book", async () => {
    const onHome = jest.fn();
    const screen = await render(
      <PaymentPaidScreen
        {...base}
        lines={["Tu plan empieza el lun 1 mar."]}
        onBook={undefined}
        onHome={onHome}
      />,
    );

    expect(screen.getAllByRole("button")).toHaveLength(1);
    await fireEvent.press(screen.getByRole("button", { name: "Listo" }));
    expect(onHome).toHaveBeenCalledTimes(1);
  });

  it.each([
    [834, 1194, 84, undefined],
    [1194, 834, 64, 630],
  ])("draws the %i × %i tablet with its layers (11Tb)", async (width, height, title, beside) => {
    jest.spyOn(Dimensions, "get").mockReturnValue({ fontScale: 1, height, scale: 2, width });
    const screen = await render(
      <WideScreens>
        <PaymentPaidScreen {...base} endsOn="2027-02-24" lines={["Tu plan ya está activo."]} />
      </WideScreens>,
    );

    expect(screen.getByRole("header", { name: "¡Pago confirmado!" })).toHaveStyle({
      fontSize: title,
    });
    expect(StyleSheet.flatten(screen.getByTestId("paid-page").props.style).marginLeft).toBe(beside);
    expect(within(screen.getByTestId("paid-plan")).getByText("Vence: mié 24 feb")).toHaveStyle({
      fontSize: 18,
    });
    expect(screen.getByRole("button", { name: "Reservar una clase" })).toBeOnTheScreen();
  });
});
