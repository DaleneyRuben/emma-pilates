import { fireEvent, render, within } from "@testing-library/react-native";

import type { AuthenticationApi } from "./authentication-api";
import { AuthenticationFlow } from "./authentication-flow";

const api = { register: jest.fn() } as unknown as AuthenticationApi;

async function openRegistration() {
  const screen = await render(<AuthenticationFlow api={api} />);
  await fireEvent.press(screen.getByRole("button", { name: "Regístrate" }));
  return screen;
}

// C6 B (owner 2026-11-19): one screen titled «Crea tu cuenta»; saving with
// fields missing names only those at the top, with a short error under each.
describe("Registration form summary", () => {
  it("titles the screen «Crea tu cuenta» under Encabezado A, with the way back to Login", async () => {
    const screen = await openRegistration();

    expect(screen.getByRole("header", { name: "Crea tu cuenta" })).toBeOnTheScreen();
    expect(screen.queryByText("Emma Pilates Studio")).toBeNull();

    await fireEvent.press(screen.getByRole("button", { name: /^Volver/ }));
    expect(screen.getByRole("button", { name: "Regístrate" })).toBeOnTheScreen();
  });

  it("names every missing field at the top after Crear cuenta", async () => {
    const screen = await openRegistration();

    expect(screen.queryByTestId("form-error-summary")).toBeNull();
    await fireEvent.press(screen.getByRole("button", { name: "Crear cuenta" }));

    expect(screen.getByText("Revisa 6 datos antes de seguir")).toBeOnTheScreen();
    expect(
      screen.getByText(
        "Nombre · Correo electrónico · Celular · Contraseña · Confirmar contraseña · ¿Cómo nos conociste?",
      ),
    ).toBeOnTheScreen();
    expect(api.register).not.toHaveBeenCalled();
  });

  // Lote 2: no leading «!»; the alert icon leads each error.
  it("puts a short error under each marked field", async () => {
    const screen = await openRegistration();
    await fireEvent.press(screen.getByRole("button", { name: "Crear cuenta" }));

    for (const error of [
      "Escribe tu nombre",
      "Escribe un correo válido",
      "Escribe tu número",
      "Usa al menos 8 caracteres",
      "Elige una opción",
    ]) {
      expect(screen.getByRole("alert", { name: error })).toBeOnTheScreen();
    }
  });

  // C01b2a: with the summary up, the empty confirmation is marked by its red
  // border alone, and the password rule gives way to the password's error.
  it("marks an empty confirmation by its border while the summary names it", async () => {
    const screen = await openRegistration();
    await fireEvent.press(screen.getByRole("button", { name: "Crear cuenta" }));

    expect(screen.queryByRole("alert", { name: "Repite la contraseña" })).toBeNull();
    expect(screen.getByLabelText("Confirmar contraseña")).toHaveStyle({ borderColor: "#A04640" });
    expect(screen.queryByText("Mínimo 8 caracteres")).toBeNull();
  });

  // OQ-3 (a): one or two wrong fields are marked on the fields alone (C01b2d, C01b2e).
  it("draws no summary for a single wrong field", async () => {
    const screen = await openRegistration();
    await fireEvent.changeText(screen.getByLabelText("Nombre"), "Lucía Mendoza");
    await fireEvent.changeText(screen.getByLabelText("Correo electrónico"), "lucia@example.com");
    await fireEvent.changeText(screen.getByLabelText("Contraseña"), "pilates2026");
    await fireEvent.changeText(screen.getByLabelText("Confirmar contraseña"), "pilates2026");
    await fireEvent.press(screen.getByRole("radio", { name: "Instagram" }));
    await fireEvent.press(screen.getByRole("button", { name: "Crear cuenta" }));

    expect(screen.queryByTestId("form-error-summary")).toBeNull();
    expect(screen.getByRole("alert", { name: "Escribe tu número" })).toBeOnTheScreen();
  });

  it("draws no summary for two wrong fields, and names three", async () => {
    const screen = await openRegistration();
    await fireEvent.changeText(screen.getByLabelText("Nombre"), "Lucía Mendoza");
    await fireEvent.changeText(screen.getByLabelText("Correo electrónico"), "lucia@example.com");
    await fireEvent.changeText(screen.getByLabelText("Contraseña"), "pilates2026");
    await fireEvent.changeText(screen.getByLabelText("Confirmar contraseña"), "pilates2026");
    await fireEvent.press(screen.getByRole("button", { name: "Crear cuenta" }));

    expect(screen.queryByTestId("form-error-summary")).toBeNull();

    await fireEvent.changeText(screen.getByLabelText("Nombre"), "");
    expect(screen.getByText("Revisa 3 datos antes de seguir")).toBeOnTheScreen();
    expect(
      within(screen.getByTestId("form-error-summary")).getByText(
        "Nombre · Celular · ¿Cómo nos conociste?",
      ),
    ).toBeOnTheScreen();
  });

  it("says «Repite la contraseña» under an empty confirmation when no summary shows", async () => {
    const screen = await openRegistration();
    await fireEvent.changeText(screen.getByLabelText("Nombre"), "Lucía Mendoza");
    await fireEvent.changeText(screen.getByLabelText("Correo electrónico"), "lucia@example.com");
    await fireEvent.changeText(screen.getByLabelText("Celular"), "70712345");
    await fireEvent.changeText(screen.getByLabelText("Contraseña"), "pilates2026");
    await fireEvent.press(screen.getByRole("radio", { name: "Instagram" }));
    await fireEvent.press(screen.getByRole("button", { name: "Crear cuenta" }));

    expect(screen.getByRole("alert", { name: "Repite la contraseña" })).toBeOnTheScreen();
  });

  it("drops a field from the summary once it is right", async () => {
    const screen = await openRegistration();
    await fireEvent.press(screen.getByRole("button", { name: "Crear cuenta" }));
    await fireEvent.changeText(screen.getByLabelText("Nombre"), "Lucía Mendoza");

    expect(screen.getByText("Revisa 5 datos antes de seguir")).toBeOnTheScreen();
  });

  it("keeps only the password rule under its field, no examples (§3.2, owner Q11)", async () => {
    const screen = await openRegistration();

    expect(screen.queryByPlaceholderText("tu@correo.com")).toBeNull();
    expect(screen.queryByText("Ej.: tu@correo.com")).toBeNull();
    expect(screen.queryByPlaceholderText("Tu nombre y apellido")).toBeNull();
    expect(screen.queryByText("Ej.: Lucía Mendoza")).toBeNull();
    expect(screen.queryByPlaceholderText("Mínimo 8 caracteres")).toBeNull();
    expect(screen.getByText("Mínimo 8 caracteres")).toBeOnTheScreen();
  });

  it("draws «¿Cómo nos conociste?» as chips, the chosen one Rosa profundo", async () => {
    const screen = await openRegistration();

    await fireEvent.press(screen.getByRole("radio", { name: "Instagram" }));

    expect(screen.getByRole("radio", { name: "Instagram" })).toHaveStyle({
      backgroundColor: "#93615D",
      minHeight: 38,
    });
    // Audit row 21 (kit `chips`): a chip is pastilla, chosen or not; only ground and tone change.
    expect(screen.getByText("Instagram")).toHaveStyle({
      color: "#FFFDFA",
      fontFamily: "FiraSans_600SemiBold",
    });
    expect(screen.getByRole("radio", { name: "TikTok" })).toHaveStyle({
      backgroundColor: "#FFFDFA",
      borderColor: "#C8A09D",
      borderWidth: 1.5,
    });
    expect(screen.getByText("¿Cómo nos conociste?")).toHaveStyle({
      fontFamily: "FiraSans_500Medium",
      fontSize: 14,
    });
  });
});
