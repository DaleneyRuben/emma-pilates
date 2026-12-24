import { fireEvent, render } from "@testing-library/react-native";

import { TextButton } from "./text-button";
import { textVariants } from "./type-scale";

// MOB-066: Maestro and RNTL reach the link by a stable id, not its Spanish label.
describe("TextButton testID", () => {
  it("puts the testID on the pressable link", async () => {
    const onPress = jest.fn();
    const screen = await render(
      <TextButton label="¿Olvidaste tu contraseña?" onPress={onPress} testID="login-forgot" />,
    );

    const link = screen.getByTestId("login-forgot");
    expect(link).toBe(screen.getByRole("button", { name: "¿Olvidaste tu contraseña?" }));
    await fireEvent.press(link);
    expect(onPress).toHaveBeenCalledTimes(1);
  });
});

// Follow-up 285: a standalone link or action is `enlace`, Work Sans 14 · 700,
// always underlined, in ink, with a 44 pt tap height; the Error tone and a
// disabled link stay ink (an error is said in words, never in colour).
describe("TextButton", () => {
  it("draws enlace in ink, underlined, 44 pt tall", async () => {
    const screen = await render(<TextButton label="Ahora no" onPress={jest.fn()} />);

    expect(screen.getByText("Ahora no")).toHaveStyle({ ...textVariants.enlace, color: "#93615D" });
    expect(screen.getByRole("button", { name: "Ahora no" })).toHaveStyle({ minHeight: 44 });
  });

  // Audit SD-12 (E-D21): a link that removes something is Destructivo.
  it("draws the destructivo tone in #A04640, still underlined", async () => {
    const screen = await render(
      <TextButton label="Quitar factura" onPress={jest.fn()} tone="destructivo" />,
    );

    expect(screen.getByText("Quitar factura")).toHaveStyle({
      ...textVariants.enlace,
      color: "#A04640",
    });
  });

  // Tester OBS18: an off link must not look like an on one. It keeps the one
  // ink (never transparent, rule 5) but drops its underline and, given a
  // reason, says why in its words.
  it("draws a disabled link in ink without its underline", async () => {
    const screen = await render(
      <>
        <TextButton label="Cancelar reserva" onPress={jest.fn()} />
        <TextButton disabled label="Volver" onPress={jest.fn()} />
      </>,
    );

    expect(screen.getByText("Cancelar reserva")).toHaveStyle({ color: "#93615D" });
    expect(screen.getByText("Volver")).toHaveStyle({ color: "#4A4A4A" });
    expect(screen.getByText("Volver")).not.toHaveStyle({ textDecorationLine: "underline" });
    expect(screen.getByRole("button", { name: "Volver" })).toBeDisabled();
  });

  it("names why a disabled link is off in its words and its hint", async () => {
    const screen = await render(
      <TextButton
        disabled
        disabledReason="Cambiar de clase · desde 2 h 30 antes"
        label="Cambiar de clase"
        onPress={jest.fn()}
      />,
    );

    const button = screen.getByRole("button", { name: "Cambiar de clase" });
    expect(button).toBeDisabled();
    expect(button).toHaveProp("accessibilityHint", "Cambiar de clase · desde 2 h 30 antes");
    expect(screen.getByText("Cambiar de clase · desde 2 h 30 antes")).toBeOnTheScreen();
  });
});

// Follow-up 360: the link under Inicio's one solid button is as big as its words.
describe("TextButton large", () => {
  it("writes the label in boton-contorno, in the link's colour", async () => {
    const screen = await render(
      <TextButton label="Ir al inicio" onPress={jest.fn()} size="large" />,
    );

    expect(screen.getByText("Ir al inicio")).toHaveStyle({
      ...textVariants["boton-contorno"],
      color: "#93615D",
    });
  });
});
