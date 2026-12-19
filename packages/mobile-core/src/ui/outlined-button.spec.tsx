import { fireEvent, render } from "@testing-library/react-native";

import { OutlinedButton } from "./outlined-button";
import { textVariants } from "./type-scale";

// UX-002: the secondary action every confirmation sheet draws, shared by both
// apps. FIX-089 (palette B): Crema with a 1.5 Rosa profundo border; the
// destructive tone looks the same, since a confirmation guards it, never red.
describe("OutlinedButton", () => {
  it("outlines the secondary action in Rosa profundo on Crema, radius 12", async () => {
    const screen = await render(<OutlinedButton label="Ver historial" onPress={jest.fn()} />);

    expect(screen.getByRole("button", { name: "Ver historial" })).toHaveStyle({
      backgroundColor: "#FFFDFA",
      borderColor: "#4A4A4A",
      borderRadius: 18,
      borderWidth: 1.5,
      minHeight: 52,
    });
    expect(screen.getByText("Ver historial")).toHaveStyle({
      ...textVariants["boton-contorno"],
      color: "#4A4A4A",
    });
  });

  // Owner decision 10 (2026-12-01): an action that ends something is an
  // outline in Destructivo, never filled.
  it("outlines the destructive tone in Destructivo", async () => {
    const onPress = jest.fn();
    const screen = await render(
      <OutlinedButton
        label="Cerrar sesión"
        onPress={onPress}
        testID="logout-confirm"
        tone="error"
      />,
    );

    const button = screen.getByTestId("logout-confirm");
    expect(button).toBe(screen.getByRole("button", { name: "Cerrar sesión" }));
    expect(button).toHaveStyle({ backgroundColor: "#FFFDFA", borderColor: "#A04640" });
    expect(screen.getByText("Cerrar sesión")).toHaveStyle({ color: "#A04640" });
    await fireEvent.press(button);
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it("draws disabled with an Arcilla border", async () => {
    const screen = await render(<OutlinedButton disabled label="Ver" onPress={jest.fn()} />);

    expect(screen.getByRole("button", { name: "Ver" })).toHaveStyle({ borderColor: "#C8A09D" });
  });

  it("shows a spinner in place of the label and ignores taps while busy", async () => {
    const onPress = jest.fn();
    const screen = await render(<OutlinedButton busy label="Cerrar sesión" onPress={onPress} />);

    const button = screen.getByRole("button", { name: "Cerrar sesión" });
    expect(button).toBeBusy();
    expect(button).toBeDisabled();
    expect(screen.getByTestId("button-spinner")).toBeOnTheScreen();
    expect(screen.getByTestId("button-label-hidden")).toHaveStyle({ opacity: 0 });
    await fireEvent.press(button);
    expect(onPress).not.toHaveBeenCalled();
  });
});

// MOB-066: Maestro reaches the button by a stable id instead of its Spanish label.
describe("OutlinedButton testID", () => {
  // Follow-up 332 (M2): «Escríbenos por WhatsApp» leads with its line icon.
  it("draws an optional line icon before the words", async () => {
    const screen = await render(
      <OutlinedButton icon="chat" label="Escríbenos por WhatsApp" onPress={jest.fn()} />,
    );

    expect(
      screen.getByTestId("button-icon-chat", { includeHiddenElements: true }),
    ).toBeOnTheScreen();
  });

  it("puts the testID on the pressable button", async () => {
    const screen = await render(
      <OutlinedButton
        label="Registrar pago en efectivo"
        onPress={jest.fn()}
        testID="client-overview-cash"
      />,
    );

    expect(screen.getByTestId("client-overview-cash")).toBe(
      screen.getByRole("button", { name: "Registrar pago en efectivo" }),
    );
  });

  // E-D36 «acciones-qr» (tester item 6): two buttons side by side keep 8 pt
  // inside their outline, so «Guardar en fotos» stays on one line.
  it("keeps 8 pt inside the outline when tight", async () => {
    const screen = await render(
      <OutlinedButton
        icon="image"
        label="Guardar en fotos"
        onPress={jest.fn()}
        size="compact"
        tight
      />,
    );

    expect(screen.getByRole("button", { name: "Guardar en fotos" })).toHaveStyle({
      paddingHorizontal: 8,
    });
  });
});

// AFT-043: as PrimaryButton, an enabled outline says solid, so Android never
// keeps the dashed outline of a disabled state (E-D36's «Guardar en fotos»).
describe("OutlinedButton once enabled", () => {
  it("draws a solid outline after being disabled", async () => {
    const screen = await render(
      <OutlinedButton disabled label="Guardar en fotos" onPress={jest.fn()} />,
    );
    await screen.rerender(<OutlinedButton label="Guardar en fotos" onPress={jest.fn()} />);

    expect(screen.getByRole("button", { name: "Guardar en fotos" })).toHaveStyle({
      borderStyle: "solid",
    });
  });
});
