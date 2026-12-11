import { fireEvent, render, within } from "@testing-library/react-native";
import { Platform } from "react-native";

import { BiometricOfferSheet } from "./biometric-offer-sheet";

const hidden = { includeHiddenElements: true };

// «Opción A»: the offer right after a password sign-in.
describe("BiometricOfferSheet", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  // Owner, 2026-11-23 (canvas D, iOS-4): the disc, one question, two answers.
  it("asks about Face ID on iOS and nothing more", async () => {
    const onEnable = jest.fn();
    const onDismiss = jest.fn();
    const screen = await render(
      <BiometricOfferSheet onDismiss={onDismiss} onEnable={onEnable} visible />,
    );

    expect(screen.getByRole("header", { name: "¿Entrar con Face ID?" })).toBeOnTheScreen();
    expect(screen.queryByText(/sin escribir tu contraseña/)).toBeNull();
    // Owner Q3: the sheet that turns it on says any saved face works.
    expect(
      screen.getByText("Sirve cualquier cara guardada en el Face ID de este iPhone."),
    ).toBeOnTheScreen();
    expect(screen.queryByText(/Perfil/)).toBeNull();
    // Audit CA-16 (C01q, E-A11a): a 56 pt rosa 100 disc around a 28 pt glyph.
    expect(screen.getByTestId("biometric-offer-disc")).toHaveStyle({
      backgroundColor: "#F9E7DF",
      borderRadius: 28,
      height: 56,
      width: 56,
    });
    expect(screen.getByTestId("glyph-faceId", hidden)).toHaveProp("width", 28);
    // Design principles §6 (E-A11a): the boards' 36×5 rosa 300 grabber.
    expect(screen.getByTestId("sheet-grabber")).toHaveStyle({
      backgroundColor: "#DAB9AB",
      height: 5,
    });
    // Design principles §2: no «Ahora no»; the X declines.
    expect(screen.queryByText("Ahora no")).toBeNull();

    await fireEvent.press(screen.getByRole("button", { name: "Usar Face ID" }));
    expect(onEnable).toHaveBeenCalledTimes(1);
    await fireEvent.press(screen.getByRole("button", { name: "Cerrar" }));
    expect(onDismiss).toHaveBeenCalledTimes(1);
    await fireEvent.press(screen.getByTestId("sheet-scrim"));
    expect(onDismiss).toHaveBeenCalledTimes(2);
  });

  it("asks about the fingerprint on Android", async () => {
    jest.replaceProperty(Platform, "OS", "android");
    const screen = await render(
      <BiometricOfferSheet onDismiss={jest.fn()} onEnable={jest.fn()} visible />,
    );

    expect(screen.getByRole("header", { name: "¿Entrar con tu huella?" })).toBeOnTheScreen();
    expect(screen.getByTestId("glyph-fingerprint", hidden)).toBeOnTheScreen();
    // Audit CB-10 (C02k): the solid action carries an 18 pt fingerprint.
    const action = screen.getByRole("button", { name: "Usar mi huella" });
    expect(within(action).getByTestId("button-icon-fingerprint", hidden)).toHaveProp("width", 18);
  });

  it("locks the X while the prompt is open", async () => {
    const onDismiss = jest.fn();
    const screen = await render(
      <BiometricOfferSheet busy onDismiss={onDismiss} onEnable={jest.fn()} visible />,
    );

    const close = screen.getByRole("button", { name: "Cerrar" });
    expect(close).toBeDisabled();
    await fireEvent.press(close);
    expect(onDismiss).not.toHaveBeenCalled();
  });
});
