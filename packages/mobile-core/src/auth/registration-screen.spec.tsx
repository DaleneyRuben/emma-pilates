import { act, fireEvent, render } from "@testing-library/react-native";
import { ScrollView } from "react-native";
import { Keyboard } from "react-native";

import { AuthenticationApiError, type AuthenticationApi } from "./authentication-api";
import { AuthenticationFlow } from "./authentication-flow";
import { colors } from "../ui/tokens";

function createApiMock(overrides: Partial<AuthenticationApi> = {}): AuthenticationApi {
  return {
    activateAccount: jest.fn(),
    cancelRegistration: jest.fn(),
    completePasswordRecovery: jest.fn(),
    correctRegistrationEmail: jest.fn(),
    inspectLink: jest.fn(),
    lookUpReferralCode: jest.fn(),
    readRegistrationStatus: jest.fn().mockResolvedValue("pending"),
    register: jest.fn().mockResolvedValue({
      email: "lucia@example.com",
      registrationContinuation: "continuation",
      status: "verification_required",
    }),
    requestPasswordRecovery: jest.fn(),
    resendRegistrationVerification: jest.fn(),
    verifyClientEmail: jest.fn(),
    ...overrides,
  } as AuthenticationApi;
}

async function openRegistration(api: AuthenticationApi) {
  const screen = await render(<AuthenticationFlow api={api} />);
  await fireEvent.press(screen.getByRole("button", { name: "Regístrate" }));
  return screen;
}

async function fillForm(
  screen: Awaited<ReturnType<typeof openRegistration>>,
  confirmation = "pilates2026",
) {
  await fireEvent.changeText(screen.getByLabelText("Nombre"), "Lucía Mendoza");
  await fireEvent.changeText(screen.getByLabelText("Correo electrónico"), "lucia@example.com");
  await fireEvent.changeText(screen.getByLabelText("Celular"), "70712345");
  await fireEvent.changeText(screen.getByLabelText("Contraseña"), "pilates2026");
  await fireEvent.changeText(screen.getByLabelText("Confirmar contraseña"), confirmation);
  await fireEvent.press(screen.getByRole("radio", { name: "Instagram" }));
}

describe("Client registration (01)", () => {
  it("draws the designed fields, button, and way back to Login", async () => {
    const screen = await openRegistration(createApiMock());

    expect(screen.getByLabelText("Nombre")).toBeOnTheScreen();
    expect(screen.getByLabelText("Correo electrónico")).toBeOnTheScreen();
    expect(screen.getByLabelText("Celular")).toBeOnTheScreen();
    expect(screen.getByLabelText("Contraseña")).toBeOnTheScreen();
    expect(screen.getByLabelText("Confirmar contraseña")).toBeOnTheScreen();
    expect(screen.getAllByRole("button", { name: "Mostrar contraseña" })).toHaveLength(2);
    expect(screen.getByRole("button", { name: "Crear cuenta" })).toBeOnTheScreen();
    // C01b: the footer is the link alone, with no loose question before it.
    expect(screen.queryByText("¿Ya tienes una cuenta?")).toBeNull();

    await fireEvent.press(screen.getByRole("button", { name: "Inicia sesión" }));

    expect(screen.getByRole("button", { name: "Regístrate" })).toBeOnTheScreen();
  });

  it("reports a mismatched confirmation under the field and sends nothing", async () => {
    const api = createApiMock();
    const screen = await openRegistration(api);

    await fillForm(screen, "pilates202");
    await fireEvent.press(screen.getByRole("button", { name: "Crear cuenta" }));

    expect(screen.getByRole("alert", { name: "Las contraseñas no coinciden" })).toBeOnTheScreen();
    expect(api.register).not.toHaveBeenCalled();
  });

  it("asks for at least eight characters, as the rule under the field says", async () => {
    const api = createApiMock();
    const screen = await openRegistration(api);

    await fireEvent.changeText(screen.getByLabelText("Nombre"), "Lucía Mendoza");
    await fireEvent.changeText(screen.getByLabelText("Correo electrónico"), "lucia@example.com");
    await fireEvent.changeText(screen.getByLabelText("Contraseña"), "corta");
    await fireEvent.changeText(screen.getByLabelText("Celular"), "70712345");
    await fireEvent.changeText(screen.getByLabelText("Confirmar contraseña"), "corta");
    await fireEvent.press(screen.getByRole("button", { name: "Crear cuenta" }));

    expect(screen.getByRole("alert", { name: "Usa al menos 8 caracteres" })).toBeOnTheScreen();
    expect(api.register).not.toHaveBeenCalled();
  });

  it("keeps the referral code collapsed and sends it once opened", async () => {
    const api = createApiMock();
    const screen = await openRegistration(api);

    expect(screen.queryByLabelText("Código de tu amiga (opcional)")).not.toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("radio", { name: "Recomendación de una amiga" }));
    await fireEvent.changeText(
      screen.getByLabelText("Código de tu amiga (opcional)"),
      " EMMA-2026 ",
    );
    await fillForm(screen);
    await fireEvent.press(screen.getByRole("button", { name: "Crear cuenta" }));

    expect(api.register).toHaveBeenCalledWith({
      acquisitionChannel: "instagram",
      email: "lucia@example.com",
      name: "Lucía Mendoza",
      password: "pilates2026",
      phone: "+591 70712345",
      referralCode: "EMMA-2026",
    });
    expect(screen.getByText("Revisa tu correo")).toBeOnTheScreen();
  });

  it("points at the referral code when the server does not know it", async () => {
    const api = createApiMock({
      register: jest.fn().mockRejectedValue(
        Object.assign(new Error("Client registration failed with 422"), {
          code: "referral_code_invalid",
        }),
      ),
    });
    const screen = await openRegistration(api);

    await fireEvent.press(screen.getByRole("radio", { name: "Recomendación de una amiga" }));
    await fireEvent.changeText(screen.getByLabelText("Código de tu amiga (opcional)"), "NADIE");
    await fillForm(screen);
    await fireEvent.press(screen.getByRole("button", { name: "Crear cuenta" }));

    expect(screen.getByRole("alert", { name: "Revisa el código de referido" })).toBeOnTheScreen();
  });
});

// BKM-011: «¿Cómo nos conociste?» is required on every new registration.
describe("Client registration (01) acquisition channel", () => {
  it("offers the eight answers and sends the one she picks", async () => {
    const api = createApiMock();
    const screen = await openRegistration(api);

    expect(screen.getByText("¿Cómo nos conociste?")).toBeOnTheScreen();
    expect(screen.getAllByRole("radio").map((option) => option.props.accessibilityLabel)).toEqual([
      "Instagram",
      "TikTok",
      "Facebook",
      "Google",
      "Recomendación de una amiga",
      "Una instructora",
      "Pasé por el estudio",
      "Otro",
    ]);
    await fillForm(screen);
    await fireEvent.press(screen.getByRole("radio", { name: "Pasé por el estudio" }));

    expect(screen.getByRole("radio", { name: "Pasé por el estudio" })).toBeChecked();
    expect(screen.getByRole("radio", { name: "Instagram" })).not.toBeChecked();
    await fireEvent.press(screen.getByRole("button", { name: "Crear cuenta" }));

    expect(api.register).toHaveBeenCalledWith(
      expect.objectContaining({ acquisitionChannel: "walk_in" }),
    );
  });

  it("asks for an answer before creating the account", async () => {
    const api = createApiMock();
    const screen = await openRegistration(api);

    await fireEvent.changeText(screen.getByLabelText("Nombre"), "Lucía Mendoza");
    await fireEvent.changeText(screen.getByLabelText("Correo electrónico"), "lucia@example.com");
    await fireEvent.changeText(screen.getByLabelText("Contraseña"), "pilates2026");
    await fireEvent.changeText(screen.getByLabelText("Celular"), "70712345");
    await fireEvent.changeText(screen.getByLabelText("Confirmar contraseña"), "pilates2026");
    await fireEvent.press(screen.getByRole("button", { name: "Crear cuenta" }));

    expect(screen.getByRole("alert", { name: "Elige una opción" })).toBeOnTheScreen();
    expect(api.register).not.toHaveBeenCalled();
  });

  it("closes the keyboard when she picks an answer, so «Crear cuenta» shows", async () => {
    const dismiss = jest.spyOn(Keyboard, "dismiss");
    const screen = await openRegistration(createApiMock());

    await fireEvent.press(screen.getByRole("radio", { name: "Google" }));

    expect(dismiss).toHaveBeenCalled();
    dismiss.mockRestore();
  });

  it("draws no hint under the open code field (C01b3)", async () => {
    const screen = await openRegistration(createApiMock());

    await fireEvent.press(screen.getByRole("radio", { name: "Recomendación de una amiga" }));

    expect(screen.getByLabelText("Código de tu amiga (opcional)")).toBeOnTheScreen();
    expect(screen.queryByText("De una amiga o de tu instructora.")).toBeNull();
  });
});

describe("Client registration (01) under the device or network limit", () => {
  const limited = (seconds: number, code = "authentication_email_throttled") =>
    createApiMock({
      register: jest
        .fn()
        .mockRejectedValue(
          new AuthenticationApiError("Client registration failed with 429", 429, code, seconds),
        ),
    });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("shows the neutral notice with the server wait instead of the generic failure", async () => {
    const screen = await openRegistration(limited(896));

    await fillForm(screen);
    await fireEvent.press(screen.getByRole("button", { name: "Crear cuenta" }));

    expect(
      screen.getByRole("alert", {
        name: "Demasiadas solicitudes. Si ya recibiste un enlace, sigue sirviendo.",
      }),
    ).toBeOnTheScreen();
    // Audit 2-94 (P20): waiting is not an error.
    expect(screen.getByRole("alert")).toHaveStyle({ color: colors.text });
    expect(screen.getByText("Podrás intentarlo en 14:56.")).toBeOnTheScreen();
    expect(
      screen.getByTestId("wait-notice-clock", { includeHiddenElements: true }),
    ).toBeOnTheScreen();
    expect(
      screen.queryByText("No pudimos crear la cuenta. Inténtalo de nuevo."),
    ).not.toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Crear cuenta" })).toBeDisabled();
    expect(screen.getByLabelText("Nombre")).toHaveDisplayValue("Lucía Mendoza");
  });

  // ADR-0120: no email was asked for, so it promises no link.
  it("asks for a few seconds when the server's password line is full", async () => {
    const screen = await openRegistration(limited(5, "password_checks_busy"));

    await fillForm(screen);
    await fireEvent.press(screen.getByRole("button", { name: "Crear cuenta" }));

    expect(screen.getByRole("alert", { name: "Danos unos segundos." })).toBeOnTheScreen();
    expect(screen.getByText("Podrás intentarlo en 0:05.")).toBeOnTheScreen();
    expect(screen.queryByText(/Demasiadas solicitudes/)).toBeNull();
    expect(screen.getByRole("button", { name: "Crear cuenta" })).toBeDisabled();
    expect(screen.getByLabelText("Nombre")).toHaveDisplayValue("Lucía Mendoza");
  });

  // E2 (redesign-coverage): the notice appears above the form while «Crear
  // cuenta» is at its end, so the form scrolls back to the top to show it.
  it("scrolls the form to the top when the wait notice appears", async () => {
    const scrollTo = jest
      .spyOn(ScrollView.prototype as { scrollTo: (options: object) => void }, "scrollTo")
      .mockImplementation(() => undefined);
    const screen = await openRegistration(limited(896));

    await fillForm(screen);
    scrollTo.mockClear();
    await fireEvent.press(screen.getByRole("button", { name: "Crear cuenta" }));

    expect(scrollTo).toHaveBeenCalledWith(expect.objectContaining({ y: 0 }));
    scrollTo.mockRestore();
  });

  it("scrolls up again when the same server error comes back", async () => {
    const scrollTo = jest
      .spyOn(ScrollView.prototype as { scrollTo: (options: object) => void }, "scrollTo")
      .mockImplementation(() => undefined);
    const screen = await openRegistration(
      createApiMock({ register: jest.fn().mockRejectedValue(new Error("network")) }),
    );

    await fillForm(screen);
    scrollTo.mockClear();
    await fireEvent.press(screen.getByRole("button", { name: "Crear cuenta" }));
    await fireEvent.press(screen.getByRole("button", { name: "Crear cuenta" }));

    expect(
      scrollTo.mock.calls.filter(([options]) => (options as { y?: number }).y === 0),
    ).toHaveLength(2);
    scrollTo.mockRestore();
  });

  it("enables «Crear cuenta» again once the wait ends", async () => {
    jest.useFakeTimers();
    const api = limited(2);
    const screen = await openRegistration(api);

    await fillForm(screen);
    await fireEvent.press(screen.getByRole("button", { name: "Crear cuenta" }));
    expect(screen.getByText("Podrás intentarlo en 0:02.")).toBeOnTheScreen();

    await act(async () => {
      jest.advanceTimersByTime(1_000);
    });
    expect(screen.getByText("Podrás intentarlo en 0:01.")).toBeOnTheScreen();
    await act(async () => {
      jest.advanceTimersByTime(1_000);
    });

    expect(screen.queryByText(/Podrás intentarlo en/)).not.toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Crear cuenta" })).toBeEnabled();
  });
});
