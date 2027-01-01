import { fireEvent, render, waitFor } from "@testing-library/react-native";
import { AccessibilityInfo, ScrollView, View } from "react-native";

import type { AuthenticationApi } from "./authentication-api";
import { AuthenticationFlow } from "./authentication-flow";

const api = { register: jest.fn() } as unknown as AuthenticationApi;

async function openRegistration() {
  const screen = await render(<AuthenticationFlow api={api} />);
  await fireEvent.press(screen.getByRole("button", { name: "Regístrate" }));
  return screen;
}

/** Every block can be measured, in the order the fields stand. */
function measureInOrder() {
  let y = 0;
  jest
    .spyOn(ScrollView.prototype, "getNativeScrollRef")
    .mockReturnValue({} as ReturnType<ScrollView["getNativeScrollRef"]>);
  jest.spyOn(View.prototype, "measureLayout").mockImplementation((_frame, onSuccess) => {
    onSuccess(0, (y += 100), 358, 90);
  });
  return jest
    .spyOn(AccessibilityInfo, "announceForAccessibilityWithOptions")
    .mockImplementation(() => undefined);
}

async function fillAllButConfirmation(screen: Awaited<ReturnType<typeof openRegistration>>) {
  await fireEvent.changeText(screen.getByLabelText("Nombre"), "Lucía Mendoza");
  await fireEvent.changeText(screen.getByLabelText("Correo electrónico"), "lucia@example.com");
  await fireEvent.changeText(screen.getByLabelText("Celular"), "70712345");
  await fireEvent.changeText(screen.getByLabelText("Contraseña"), "pilates2026");
  await fireEvent.press(screen.getByRole("radio", { name: "Instagram" }));
}

// C6 B (owner 2026-11-19): one screen titled «Crea tu cuenta»; saving with
// fields missing marks each one with a short error under it.
describe("Registration form", () => {
  afterEach(() => {
    jest.clearAllMocks();
    jest.restoreAllMocks();
  });

  it("titles the screen «Crea tu cuenta» under Encabezado A, with the way back to Login", async () => {
    const screen = await openRegistration();

    expect(screen.getByRole("header", { name: "Crea tu cuenta" })).toBeOnTheScreen();
    expect(screen.queryByText("Emma Pilates Studio")).toBeNull();

    await fireEvent.press(screen.getByRole("button", { name: /^Volver/ }));
    expect(screen.getByRole("button", { name: "Regístrate" })).toBeOnTheScreen();
  });

  // Owner, 2027-01-01: no box at the top; the form goes to the first field in red.
  it("goes to the first field in red after Crear cuenta, with no summary", async () => {
    const announce = measureInOrder();
    const screen = await openRegistration();

    await fireEvent.press(screen.getByRole("button", { name: "Crear cuenta" }));

    await waitFor(() =>
      expect(announce).toHaveBeenCalledWith("Escribe tu nombre", { queue: true }),
    );
    expect(announce).toHaveBeenCalledTimes(1);
    expect(screen.queryByText(/Revisa \d datos?/)).toBeNull();
    expect(api.register).not.toHaveBeenCalled();
  });

  it("goes to the friend's code the server refused", async () => {
    const announce = measureInOrder();
    jest
      .mocked(api.register)
      .mockRejectedValueOnce(Object.assign(new Error(), { code: "referral_self_reference" }));
    const screen = await openRegistration();
    await fillAllButConfirmation(screen);
    await fireEvent.changeText(screen.getByLabelText("Confirmar contraseña"), "pilates2026");
    await fireEvent.press(screen.getByRole("radio", { name: "Recomendación de una amiga" }));

    await fireEvent.press(screen.getByRole("button", { name: "Crear cuenta" }));

    await waitFor(() =>
      expect(announce).toHaveBeenCalledWith("Revisa el código de referido", { queue: true }),
    );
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
      "Repite la contraseña",
      "Elige una opción",
    ]) {
      expect(screen.getByRole("alert", { name: error })).toBeOnTheScreen();
    }
    // The password rule gives way to the password's error.
    expect(screen.queryByText("Mínimo 8 caracteres")).toBeNull();
  });

  it("marks an empty confirmation with its sentence and its red border", async () => {
    const screen = await openRegistration();
    await fillAllButConfirmation(screen);
    await fireEvent.press(screen.getByRole("button", { name: "Crear cuenta" }));

    expect(screen.getByRole("alert", { name: "Repite la contraseña" })).toBeOnTheScreen();
    expect(screen.getByLabelText("Confirmar contraseña")).toHaveStyle({ borderColor: "#A04640" });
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
      minHeight: 44,
    });
    // Audit row 21 (kit `chips`): a chip is pastilla, chosen or not; only ground and tone change.
    expect(screen.getByText("Instagram")).toHaveStyle({
      color: "#FFFDFA",
      fontFamily: "FiraSans_600SemiBold",
    });
    expect(screen.getByRole("radio", { name: "TikTok" })).toHaveStyle({
      backgroundColor: "#FFFDFA",
      borderColor: "#C8A09D",
      borderWidth: 1,
    });
    expect(screen.getByText("¿Cómo nos conociste?")).toHaveStyle({
      fontFamily: "FiraSans_500Medium",
      fontSize: 14,
    });
  });
});
