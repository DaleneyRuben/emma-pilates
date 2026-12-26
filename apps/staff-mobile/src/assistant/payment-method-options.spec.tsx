import { colors } from "@pilates/mobile-core";
import { render, within } from "@testing-library/react-native";
import { Dimensions, StyleSheet } from "react-native";

import { PaymentMethodOptions, type PaymentMethod } from "./payment-method-options";

const options = (selected: PaymentMethod | null, lockedTo: PaymentMethod | null = null) =>
  render(
    <PaymentMethodOptions lockedTo={lockedTo} onSelect={() => undefined} selected={selected} />,
  );

// E-P02 and E-P05: «Cómo paga», the chosen way filled with a check after its label.
describe("PaymentMethodOptions", () => {
  afterEach(() => jest.restoreAllMocks());

  // 15A (owner, 2026-12-24): nothing chosen on entry, each way with its icon.
  it("starts with neither way chosen, each 76 high with its icon", async () => {
    const screen = await options(null);

    for (const [way, icon] of [
      ["cash", "money"],
      ["qr", "qr"],
    ]) {
      const option = screen.getByTestId(`payment-method-${way}`);
      expect(option).toHaveProp("accessibilityState", { checked: false, disabled: false });
      expect(option).toHaveStyle({ backgroundColor: colors.card, minHeight: 76 });
      const shapes = within(option);
      expect(
        shapes.getByTestId(`glyph-${icon}`, { includeHiddenElements: true }),
      ).toBeOnTheScreen();
      expect(shapes.queryByTestId("glyph-check", { includeHiddenElements: true })).toBeNull();
    }
  });

  // At 320, or on a narrow phone with large letters, «Efectivo» and its check need the whole line.
  it.each<[number, number, "column" | "row"]>([
    [390, 1, "row"],
    [390, 1.2, "row"],
    // The app's letters stop growing at 1.3.
    [390, 2, "row"],
    [360, 1, "row"],
    [320, 1, "column"],
    [360, 1.3, "column"],
    [834, 1.3, "row"],
  ])(
    "sets the ways of a screen of %i at letter %f in a %s",
    async (width, fontScale, direction) => {
      jest.spyOn(Dimensions, "get").mockReturnValue({ width, height: 844, scale: 2, fontScale });
      const screen = await options("cash");

      expect(screen.getByTestId("payment-methods")).toHaveStyle({
        flexDirection: direction,
      });
    },
  );

  it("puts a check after the chosen way's label", async () => {
    const screen = await options("cash");

    const cash = within(screen.getByTestId("payment-method-cash"));
    expect(cash.getByTestId("glyph-check", { includeHiddenElements: true })).toHaveProp(
      "stroke",
      colors.white,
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
    expect(screen.getByTestId("payment-method-cash")).toHaveProp("accessibilityLabel", "Efectivo");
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
