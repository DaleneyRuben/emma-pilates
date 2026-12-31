import { fireEvent, render, within } from "@testing-library/react-native";

import { AuthenticationApiError, type AuthenticationApi } from "./authentication-api";
import { AuthenticationFlow } from "./authentication-flow";
import { CheckEmailScreen } from "./check-email-screen";
import { createEmailRequestLog } from "./email-request-log";
import { colors } from "../ui/tokens";

function createApiMock(overrides: Partial<AuthenticationApi> = {}): AuthenticationApi {
  return {
    activateAccount: jest.fn(),
    cancelRegistration: jest.fn().mockResolvedValue(undefined),
    completePasswordRecovery: jest.fn(),
    correctRegistrationEmail: jest.fn().mockResolvedValue({
      email: "lucia.mendoza@example.com",
      status: "verification_required",
    }),
    inspectLink: jest.fn(),
    register: jest.fn().mockResolvedValue({
      email: "lucia.mendosa@example.com",
      registrationContinuation: "continuation",
      status: "verification_required",
    }),
    requestPasswordRecovery: jest.fn(),
    resendRegistrationVerification: jest
      .fn()
      .mockResolvedValue({ status: "verification_required" }),
    verifyClientEmail: jest.fn(),
    ...overrides,
  } as AuthenticationApi;
}

/** V03-24: the address may ask for another email a minute after the last one. */
function aMinuteLater() {
  const later = Date.now() + 61_000;
  jest.spyOn(Date, "now").mockReturnValue(later);
}

afterEach(() => {
  jest.restoreAllMocks();
});

async function registerAndCheckEmail(api: AuthenticationApi) {
  const screen = await render(<AuthenticationFlow api={api} />);
  await fireEvent.press(screen.getByRole("button", { name: "Regístrate" }));
  await fireEvent.changeText(screen.getByLabelText("Nombre"), "Lucía Mendoza");
  await fireEvent.changeText(
    screen.getByLabelText("Correo electrónico"),
    "lucia.mendosa@example.com",
  );
  await fireEvent.changeText(screen.getByLabelText("Contraseña"), "pilates2026");
  await fireEvent.changeText(screen.getByLabelText("Celular"), "70712345");
  await fireEvent.changeText(screen.getByLabelText("Confirmar contraseña"), "pilates2026");
  await fireEvent.press(screen.getByRole("radio", { name: "Instagram" }));
  await fireEvent.press(screen.getByRole("button", { name: "Crear cuenta" }));
  aMinuteLater();
  return screen;
}

describe("Revisa tu correo (01)", () => {
  // Follow-up 361 (14B): what the email looks like, where it went and one button.
  it("shows the email she must look for and where it went", async () => {
    const screen = await registerAndCheckEmail(createApiMock());

    expect(screen.getByRole("header", { name: "Revisa tu correo" })).toBeOnTheScreen();
    expect(screen.getByText("Te enviamos este mensaje a")).toBeOnTheScreen();
    expect(screen.getByText("lucia.mendosa@example.com")).toBeOnTheScreen();
    expect(screen.getByRole("image")).toHaveAccessibleName(
      "Correo de Emma Pilates Studio: «Confirma tu correo para activar tu cuenta», con el botón «Confirmar mi correo»",
    );
    expect(screen.queryByRole("button", { name: "Confirmar mi correo" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Reenviar correo" })).toBeNull();
    expect(screen.queryByText(/7 días/)).toBeNull();
    expect(screen.getByRole("button", { name: "No me llegó" })).toHaveStyle({
      borderColor: "#93615D",
      minHeight: 56,
    });

    await fireEvent.press(screen.getByRole("button", { name: "Volver a Iniciar sesión" }));
    expect(screen.getByRole("button", { name: "Regístrate" })).toBeOnTheScreen();
  });

  it("keeps where to look and the three ways out behind «No me llegó»", async () => {
    const screen = await registerAndCheckEmail(createApiMock());

    await fireEvent.press(screen.getByRole("button", { name: "No me llegó" }));

    expect(screen.getByText("¿No te llegó?")).toBeOnTheScreen();
    expect(
      screen.getByText("Mira en correo no deseado. El enlace vence en 24 horas."),
    ).toBeOnTheScreen();
    expect(screen.getByTestId("sheet-grabber")).toHaveStyle({ backgroundColor: "#D8C9BB" });
    for (const name of ["Reenviar correo", "Cambiar correo", "Cancelar registro"]) {
      expect(screen.getByRole("button", { name })).toHaveStyle({ minHeight: 64 });
    }
    expect(screen.getAllByTestId("check-email-option-disc")[0]).toHaveStyle({
      backgroundColor: "#EFE1DD",
      height: 36,
      width: 36,
    });
    await fireEvent.press(screen.getByRole("button", { name: "Cerrar" }));
    expect(screen.queryByText("¿No te llegó?")).toBeNull();
  });

  it("confirms a resend over the button and names only the newest link", async () => {
    const api = createApiMock();
    const screen = await registerAndCheckEmail(api);

    await fireEvent.press(screen.getByRole("button", { name: "No me llegó" }));
    await fireEvent.press(screen.getByRole("button", { name: "Reenviar correo" }));

    expect(api.resendRegistrationVerification).toHaveBeenCalledWith("continuation");
    expect(screen.queryByText("¿No te llegó?")).toBeNull();
    const notice = within(screen.getByTestId("check-email-actions")).getByTestId("resent-notice");
    expect(
      within(notice).getByText("Te enviamos otro correo. Usa el enlace más reciente."),
    ).toBeOnTheScreen();
    expect(
      within(notice).getByTestId("glyph-check", { includeHiddenElements: true }),
    ).toBeOnTheScreen();
  });

  it("says a failed resend over the button", async () => {
    const api = createApiMock({
      resendRegistrationVerification: jest.fn().mockRejectedValue(new Error("offline")),
    });
    const screen = await registerAndCheckEmail(api);

    await fireEvent.press(screen.getByRole("button", { name: "No me llegó" }));
    await fireEvent.press(screen.getByRole("button", { name: "Reenviar correo" }));

    expect(screen.queryByText("¿No te llegó?")).toBeNull();
    const alert = within(screen.getByTestId("check-email-failure")).getByRole("alert");
    expect(alert).toHaveTextContent("No pudimos reenviar el correo. Inténtalo de nuevo.");
    expect(alert).toHaveStyle({ color: colors.destructivo });
  });

  // C01m3: a failed correction is the danger aviso between the field and the button.
  it("says a failed address correction on the form alert", async () => {
    const api = createApiMock({
      correctRegistrationEmail: jest.fn().mockRejectedValue(new Error("offline")),
    });
    const screen = await registerAndCheckEmail(api);

    await fireEvent.press(screen.getByRole("button", { name: "No me llegó" }));
    await fireEvent.press(screen.getByRole("button", { name: "Cambiar correo" }));
    await fireEvent.press(screen.getByRole("button", { name: "Enviar enlace" }));

    expect(await screen.findByTestId("form-alert")).toHaveAccessibleName(
      "No pudimos cambiar el correo. Inténtalo de nuevo.",
    );
  });

  // C01m4, audit 2-94 (P20): waiting is not an error.
  it("says the wait of a limited address correction in ink", async () => {
    const api = createApiMock({
      correctRegistrationEmail: jest
        .fn()
        .mockRejectedValue(new AuthenticationApiError("limited", 429, "rate_limit_exceeded", 30)),
    });
    const screen = await registerAndCheckEmail(api);

    await fireEvent.press(screen.getByRole("button", { name: "No me llegó" }));
    await fireEvent.press(screen.getByRole("button", { name: "Cambiar correo" }));
    await fireEvent.press(screen.getByRole("button", { name: "Enviar enlace" }));

    expect(await screen.findByRole("alert")).toHaveStyle({ color: colors.text });
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Demasiadas solicitudes. El enlace que ya tienes sigue sirviendo.",
    );
    expect(screen.getByText("Podrás intentarlo en 0:30.")).toBeOnTheScreen();
  });

  it("shows a device or network limit with the server wait", async () => {
    const api = createApiMock({
      resendRegistrationVerification: jest
        .fn()
        .mockRejectedValue(new AuthenticationApiError("limited", 429, "rate_limit_exceeded", 45)),
    });
    const screen = await registerAndCheckEmail(api);

    await fireEvent.press(screen.getByRole("button", { name: "No me llegó" }));
    await fireEvent.press(screen.getByRole("button", { name: "Reenviar correo" }));

    // C01c5: one sentence; the countdown lives on the row alone, which waits.
    expect(screen.getByText("El enlace que te enviamos sigue sirviendo.")).toBeOnTheScreen();
    const row = screen.getByRole("button", { name: "Reenviar en 0:45" });
    expect(row).toBeDisabled();
    expect(row).toHaveStyle({ opacity: 0.45 });
    expect(screen.getByRole("button", { name: "Cambiar correo" })).toBeEnabled();
  });

  it("asks before cancelling the registration", async () => {
    const api = createApiMock();
    const screen = await registerAndCheckEmail(api);
    const openOptions = () => fireEvent.press(screen.getByRole("button", { name: "No me llegó" }));

    await openOptions();
    await fireEvent.press(screen.getByRole("button", { name: "Cancelar registro" }));
    expect(screen.getByText("¿Cancelar tu registro?")).toBeOnTheScreen();
    expect(
      screen.getByText(
        "El enlace deja de funcionar y el correo queda libre para registrarte de nuevo.",
      ),
    ).toBeOnTheScreen();
    // Audit CA-08 (C01x): the confirming action is the Destructivo outline.
    expect(screen.getByRole("button", { name: "Sí, cancelar registro" })).toHaveStyle({
      backgroundColor: "#FFFDFA",
      borderColor: "#A04640",
    });
    expect(screen.queryByRole("button", { name: "Volver" })).toBeNull();
    await fireEvent.press(screen.getByRole("button", { name: "Cerrar" }));
    expect(api.cancelRegistration).not.toHaveBeenCalled();

    await openOptions();
    await fireEvent.press(screen.getByRole("button", { name: "Cancelar registro" }));
    await fireEvent.press(screen.getByRole("button", { name: "Sí, cancelar registro" }));

    expect(api.cancelRegistration).toHaveBeenCalledWith("continuation");
    expect(screen.getByRole("button", { name: "Regístrate" })).toBeOnTheScreen();
  });

  it("corrects the address from the options sheet", async () => {
    const api = createApiMock();
    const screen = await registerAndCheckEmail(api);

    await fireEvent.press(screen.getByRole("button", { name: "No me llegó" }));
    await fireEvent.press(screen.getByRole("button", { name: "Cambiar correo" }));

    // C01m, 01Tm: no intro and no body «Volver» or «Ir atrás»; the header
    // names «Revisa tu correo».
    expect(screen.queryByText(/Escribe el correo correcto/)).toBeNull();
    expect(screen.queryByRole("button", { name: "Volver" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Ir atrás" })).toBeNull();
    expect(screen.getByRole("button", { name: "Volver a Revisa tu correo" })).toBeOnTheScreen();
    await fireEvent.changeText(
      screen.getByLabelText("Correo electrónico"),
      "lucia.mendoza@example.com",
    );
    await fireEvent.press(screen.getByRole("button", { name: "Enviar enlace" }));

    expect(api.correctRegistrationEmail).toHaveBeenCalledWith({
      email: "lucia.mendoza@example.com",
      registrationContinuation: "continuation",
    });
    expect(screen.getByText("lucia.mendoza@example.com")).toBeOnTheScreen();
  });

  it("says the registration lapsed once its 7-day window has passed", async () => {
    const onRegisterAgain = jest.fn();
    const screen = await render(
      <CheckEmailScreen
        api={createApiMock()}
        emailRequestLog={createEmailRequestLog()}
        onBack={jest.fn()}
        onCancelled={jest.fn()}
        onConfirmed={jest.fn()}
        onCorrect={jest.fn()}
        onRegisterAgain={onRegisterAgain}
        onResent={jest.fn()}
        pending={{
          email: "lucia@example.com",
          pendingExpiresAt: Date.now() - 1_000,
          registrationContinuation: "continuation",
        }}
      />,
    );

    expect(screen.getByText("El registro venció")).toBeOnTheScreen();
    expect(
      screen.getByText("Pasaron 7 días sin verificar tu correo y borramos el registro."),
    ).toBeOnTheScreen();
    // C01v: the other way out says where it goes.
    expect(screen.getByRole("button", { name: "Ir a iniciar sesión" })).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: "Volver a iniciar sesión" })).toBeNull();
    await fireEvent.press(screen.getByRole("button", { name: "Registrarme de nuevo" }));
    expect(onRegisterAgain).toHaveBeenCalled();
  });
});
