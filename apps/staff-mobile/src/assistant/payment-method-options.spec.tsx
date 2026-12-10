import { colors } from "@pilates/mobile-core";
import { render, within } from "@testing-library/react-native";
import { StyleSheet } from "react-native";

import { PaymentMethodOptions, type PaymentMethod } from "./payment-method-options";

const options = (selected: PaymentMethod, lockedTo: PaymentMethod | null = null) =>
  render(
    <PaymentMethodOptions lockedTo={lockedTo} onSelect={() => undefined} selected={selected} />,
  );

// E-P02 and E-P05: «Cómo paga», the chosen way filled with a check after its label.
describe("PaymentMethodOptions", () => {
  it("puts a check after the chosen way's label", async () => {
    const screen = await options("cash");

    const cash = within(screen.getByTestId("payment-method-cash"));
    expect(cash.getByTestId("glyph-check", { includeHiddenElements: true })).toHaveProp(
      "stroke",
      colors.onEmphasis,
    );
    expect(
      within(screen.getByTestId("payment-method-qr")).queryByTestId("glyph-check", {
        includeHiddenElements: true,
      }),
    ).toBeNull();
  });

  // E-P02: the options carry only their names.
  it("draws no line under an open way", async () => {
    const screen = await options("cash");

    expect(screen.queryByText("Entra a la caja de hoy")).toBeNull();
    expect(screen.queryByText("Subes el comprobante")).toBeNull();
    expect(screen.getByTestId("payment-method-cash")).toHaveProp(
      "accessibilityLabel",
      "Efectivo",
    );
  });

  it("checks QR when it is the chosen way", async () => {
    const screen = await options("qr");

    expect(
      within(screen.getByTestId("payment-method-qr")).getByTestId("glyph-check", {
        includeHiddenElements: true,
      }),
    ).toBeOnTheScreen();
  });

  // E-P02a: the way closed by a pending payment sits on rosa 50 behind a dashed 400 line.
  it("draws the way closed by a pending payment dashed on rosa 50", async () => {
    const screen = await options("cash", "cash");

    const closed = StyleSheet.flatten(screen.getByTestId("payment-method-qr").props.style);
    expect(closed).toMatchObject({
      backgroundColor: colors.background,
      borderColor: colors.borderStrong,
      borderStyle: "dashed",
    });
    // OQ-16: the closed way says why with a tag on the option.
    expect(
      within(screen.getByTestId("payment-method-qr")).getByText("Pago en revisión"),
    ).toBeOnTheScreen();
    expect(screen.getByTestId("payment-method-qr")).toHaveProp(
      "accessibilityLabel",
      "QR. Pago en revisión",
    );
    expect(screen.queryByText("Hay un pago en revisión")).toBeNull();
    expect(
      StyleSheet.flatten(screen.getByTestId("payment-method-cash").props.style).borderStyle,
    ).toBeUndefined();
  });
});
