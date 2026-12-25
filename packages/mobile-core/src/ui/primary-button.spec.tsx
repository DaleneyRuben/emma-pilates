import { fireEvent, render, within } from "@testing-library/react-native";

import { PrimaryButton } from "./primary-button";
import { textVariants } from "./type-scale";

// MOB-060, design follow-up 93: a submitting button shows it is working.
describe("PrimaryButton while busy", () => {
  it("keeps its fill and shows a spinner beside its words (C04y)", async () => {
    const screen = await render(<PrimaryButton busy label="Iniciar sesión" />);

    const button = screen.getByRole("button", { name: "Iniciar sesión" });
    // FIX-089: Rosa profundo, radius 12.
    expect(button).toHaveStyle({ backgroundColor: "#93615D", borderRadius: 18, minHeight: 52 });
    expect(screen.getByTestId("primary-button-spinner")).toBeOnTheScreen();
    expect(screen.getByText("Iniciar sesión")).toBeVisible();
  });

  it("tells screen readers it is busy and ignores taps", async () => {
    const onPress = jest.fn();
    const screen = await render(<PrimaryButton busy label="Iniciar sesión" onPress={onPress} />);

    const button = screen.getByRole("button", { name: "Iniciar sesión" });
    expect(button).toBeBusy();
    expect(button).toBeDisabled();
    await fireEvent.press(button);
    expect(onPress).not.toHaveBeenCalled();
  });

  it("shows the label and no spinner when idle", async () => {
    const screen = await render(<PrimaryButton label="Iniciar sesión" />);

    expect(screen.queryByTestId("primary-button-spinner")).toBeNull();
    expect(screen.getByRole("button", { name: "Iniciar sesión" })).not.toBeBusy();
  });
});

// MOB-066: Maestro and RNTL reach the button by a stable id, not its Spanish label.
describe("PrimaryButton testID", () => {
  it("puts the testID on the pressable button", async () => {
    const screen = await render(<PrimaryButton label="Iniciar sesión" testID="login-submit" />);

    expect(screen.getByTestId("login-submit")).toBe(
      screen.getByRole("button", { name: "Iniciar sesión" }),
    );
  });
});

// FIX-089 (palette B): Rosa profundo with a Crema Work Sans label; destructive
// actions take the secondary look; disabled says why.
describe("PrimaryButton palette B", () => {
  it("labels in white boton", async () => {
    const screen = await render(<PrimaryButton label="Reservar clase" />);

    expect(screen.getByText("Reservar clase")).toHaveStyle({
      ...textVariants.boton,
      color: "#FFFFFF",
    });
  });

  // Owner decision 10 (2026-12-01): every action that ends something is an
  // outline in Destructivo, never the solid button.
  it.each(["error", "destructivo"] as const)(
    "outlines the %s tone in Destructivo",
    async (tone) => {
      const screen = await render(<PrimaryButton label="Sí, cancelar" tone={tone} />);

      expect(screen.getByRole("button", { name: "Sí, cancelar" })).toHaveStyle({
        backgroundColor: "#FFFDFA",
        borderColor: "#A04640",
        borderWidth: 1.5,
      });
      expect(screen.getByText("Sí, cancelar")).toHaveStyle({ color: "#A04640" });
    },
  );

  // Owner, 2026-12-22 (1.7.0): a blocked action is the same solid button at
  // 40 %, as the boards and the admin web draw it; it says why as its own label.
  it("draws disabled as the solid button at 40 % with the reason as its label", async () => {
    const screen = await render(
      <PrimaryButton disabled disabledReason="Sin clases en tu plan" label="Reservar clase" />,
    );

    const button = screen.getByRole("button", { name: "Reservar clase" });
    expect(button).toHaveStyle({
      backgroundColor: "#93615D",
      borderColor: "#93615D",
      borderStyle: "solid",
      borderWidth: 1.5,
      opacity: 0.4,
    });
    expect(within(button).getByText("Sin clases en tu plan")).toHaveStyle({
      ...textVariants.boton,
      color: "#FFFFFF",
    });
    expect(screen.queryByText("Reservar clase")).toBeNull();
    expect(screen.getAllByText("Sin clases en tu plan")).toHaveLength(1);
  });

  // Android fades each layer on its own unless told so: the white label would
  // let the rose through and read fainter than on iOS.
  it("fades the fill and its label as one piece", async () => {
    const screen = await render(<PrimaryButton disabled label="Reservar clase" />);

    expect(screen.getByRole("button", { name: "Reservar clase" })).toHaveProp(
      "needsOffscreenAlphaCompositing",
      true,
    );
  });

  it("still tells screen readers it is disabled and why", async () => {
    const onPress = jest.fn();
    const screen = await render(
      <PrimaryButton
        disabled
        disabledReason="Sin clases en tu plan"
        label="Reservar clase"
        onPress={onPress}
      />,
    );

    const button = screen.getByRole("button", { name: "Reservar clase" });
    expect(button).toBeDisabled();
    expect(button).toHaveProp("accessibilityHint", "Sin clases en tu plan");
    await fireEvent.press(button);
    expect(onPress).not.toHaveBeenCalled();
  });

  // E-D05a, E-D11a, E-D44a: a blocked rejection is the same rose, not a red outline.
  it.each(["error", "destructivo"] as const)("draws a disabled %s alike", async (tone) => {
    const screen = await render(<PrimaryButton disabled label="Confirmar rechazo" tone={tone} />);

    expect(screen.getByRole("button", { name: "Confirmar rechazo" })).toHaveStyle({
      backgroundColor: "#93615D",
      borderColor: "#93615D",
      opacity: 0.4,
    });
    expect(screen.getByText("Confirmar rechazo")).toHaveStyle({ color: "#FFFFFF" });
  });

  it.each([{ busy: true, disabled: true }, { busy: true }, {}])(
    "stays at full strength while %j",
    async (props) => {
      const screen = await render(<PrimaryButton label="Reservar clase" {...props} />);

      expect(screen.getByRole("button", { name: "Reservar clase" })).toHaveStyle({ opacity: 1 });
    },
  );

  it("keeps its own label when disabled without a reason", async () => {
    const screen = await render(<PrimaryButton disabled label="Reservar clase" />);

    expect(screen.getByText("Reservar clase")).toBeOnTheScreen();
  });

  it("hides the reason while the button can be pressed", async () => {
    const screen = await render(<PrimaryButton disabledReason="Motivo" label="Reservar clase" />);

    expect(screen.queryByText("Motivo")).toBeNull();
  });
});

// The testing session on Android (#24): «Elegir factura» turned into «Subir
// factura» in the same button, Android kept the old text view's measured
// width, and «factura» wrapped out of sight. A new label gets a new view.
describe("PrimaryButton label on Android", () => {
  it("draws a changed label in a fresh text view", async () => {
    const screen = await render(<PrimaryButton label="Elegir factura" />);
    const before = screen.getByText("Elegir factura");

    await screen.rerender(<PrimaryButton label="Subir factura" />);

    expect(screen.getByText("Subir factura")).not.toBe(before);
    expect(before).not.toBeOnTheScreen();
  });

  // A fresh view measured «Subir factura» short as well, so the label no
  // longer depends on its own measured width: it takes the button's.
  it("lays the label across the whole button, centred", async () => {
    const screen = await render(<PrimaryButton label="Subir factura" />);

    expect(screen.getByTestId("button-label")).toHaveStyle({ alignSelf: "stretch" });
    expect(screen.getByText("Subir factura")).toHaveStyle({ textAlign: "center" });
  });
});

// C17v: on the dark 600 viewer the solid action is white with an ink label.
describe("PrimaryButton on a dark ground", () => {
  it("fills white with a white rule and an ink label", async () => {
    const screen = await render(<PrimaryButton label="Descargar" tone="onDark" />);

    expect(screen.getByRole("button", { name: "Descargar" })).toHaveStyle({
      backgroundColor: "#93615D",
      borderColor: "#93615D",
    });
    expect(screen.getByText("Descargar")).toHaveStyle({ color: "#FFFFFF" });
  });
});

// Follow-up 360: the one solid button under a screen's big drawing.
describe("PrimaryButton stage", () => {
  it("is 54 pt high", async () => {
    const screen = await render(<PrimaryButton label="Comprar un plan" size="stage" />);

    expect(screen.getByRole("button", { name: "Comprar un plan" })).toHaveStyle({ minHeight: 54 });
  });
});
