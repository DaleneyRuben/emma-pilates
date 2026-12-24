import { fireEvent, render, within } from "@testing-library/react-native";

import { AuthenticationApiError, type AuthenticationApi } from "./authentication-api";
import { AuthenticationFlow } from "./authentication-flow";
import { CheckEmailScreen } from "./pending-registration-screens";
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
  return screen;
}

describe("Revisa tu correo (01)", () => {
  // Walkthrough 2026-11-04 n.º 18 (DES-012, proposal A «Lo esencial»): the
  // address, one line of what to do and two buttons; the rest in a sheet.
  it("says where the link went and what to do, in two lines", async () => {
    const screen = await registerAndCheckEmail(createApiMock());

    expect(screen.getByText("Revisa tu correo")).toBeOnTheScreen();
    expect(screen.getByText("Te enviamos un enlace a")).toBeOnTheScreen();
    expect(screen.getByText("lucia.mendosa@example.com")).toBeOnTheScreen();
    expect(screen.getByText("Ábrelo para activar tu cuenta.")).toBeOnTheScreen();
    expect(screen.queryByText(/7 días/)).toBeNull();
    expect(screen.queryByText(/Si el registro puede continuar/)).toBeNull();

    await fireEvent.press(screen.getByRole("button", { name: "Iniciar sesión" }));
    expect(screen.getByRole("button", { name: "Regístrate" })).toBeOnTheScreen();
  });

  it("keeps the deadlines, the correction and the cancellation in the options sheet", async () => {
    const screen = await registerAndCheckEmail(createApiMock());

    await fireEvent.press(screen.getByRole("button", { name: "¿Correo equivocado? Ver opciones" }));

    expect(screen.getByText("Opciones")).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Cambiar correo" })).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Cancelar registro" })).toBeOnTheScreen();
    // Audit CA-13 (C01o): 48 pt rows with 40 pt rosa 100 discs and 20 pt glyphs in a
    // rosa 100 list, the hairline inset 12 pt; the shared grabber on top.
    expect(screen.getByTestId("sheet-grabber")).toHaveStyle({ backgroundColor: "#D8C9BB" });
    expect(screen.getByTestId("check-email-options")).toHaveStyle({
      borderColor: "#DABDB8",
    });
    expect(screen.getByRole("button", { name: "Cambiar correo" })).toHaveStyle({
      minHeight: 48,
      paddingVertical: 12,
    });
    const discs = screen.getAllByTestId("check-email-option-disc");
    expect(discs[0]).toHaveStyle({ backgroundColor: "#EFE1DD", height: 40, width: 40 });
    expect(screen.getByTestId("glyph-mail", { includeHiddenElements: true })).toHaveProp(
      "width",
      20,
    );
    expect(screen.getByTestId("check-email-options-divider")).not.toHaveStyle({
      marginHorizontal: 12,
    });
    // C01o: the rows carry no hints, and the deadline is one short line.
    expect(screen.queryByText("Si lo escribiste mal")).toBeNull();
    expect(screen.queryByText("Libera el correo para empezar de nuevo")).toBeNull();
    expect(screen.getByText("Vence en 24 horas.")).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("button", { name: "Cerrar" }));
    expect(screen.queryByText("Opciones")).toBeNull();
  });

  it("confirms a resend and names only the newest link", async () => {
    const api = createApiMock();
    const screen = await registerAndCheckEmail(api);

    await fireEvent.press(screen.getByRole("button", { name: "Reenviar correo" }));

    expect(api.resendRegistrationVerification).toHaveBeenCalledWith("continuation");
    expect(
      screen.getByText("Te enviamos otro correo. Usa el enlace más reciente."),
    ).toBeOnTheScreen();
    // C01c4: after the card, before the buttons, the white aviso with its check.
    const notice = within(screen.getByTestId("auth-actions")).getByTestId("resent-notice");
    expect(notice).toHaveStyle({
      backgroundColor: "#FFFDFA",
      borderColor: "#DABDB8",
      borderRadius: 14,
      paddingHorizontal: 14,
      paddingVertical: 12,
    });
    expect(within(notice).getByTestId("glyph-check", { includeHiddenElements: true })).toHaveProp(
      "width",
      18,
    );
  });

  // C01c6: a failed resend is the danger aviso after the card, before the buttons.
  it("says a failed resend on the form alert outside the card", async () => {
    const api = createApiMock({
      resendRegistrationVerification: jest.fn().mockRejectedValue(new Error("offline")),
    });
    const screen = await registerAndCheckEmail(api);

    await fireEvent.press(screen.getByRole("button", { name: "Reenviar correo" }));

    const alert = within(screen.getByTestId("auth-actions")).getByTestId("form-alert");
    expect(alert).toHaveAccessibleName("No pudimos reenviar el correo. Inténtalo de nuevo.");
    expect(
      within(alert).getByTestId("form-alert-icon", { includeHiddenElements: true }),
    ).toBeOnTheScreen();
  });

  // C01m3: a failed correction is the danger aviso between the field and the button.
  it("says a failed address correction on the form alert", async () => {
    const api = createApiMock({
      correctRegistrationEmail: jest.fn().mockRejectedValue(new Error("offline")),
    });
    const screen = await registerAndCheckEmail(api);

    await fireEvent.press(screen.getByRole("button", { name: "¿Correo equivocado? Ver opciones" }));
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

    await fireEvent.press(screen.getByRole("button", { name: "¿Correo equivocado? Ver opciones" }));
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

    await fireEvent.press(screen.getByRole("button", { name: "Reenviar correo" }));

    // C01c5: one sentence; the countdown lives on the resend button alone.
    expect(screen.getByText("El enlace que te enviamos sigue sirviendo.")).toBeOnTheScreen();
    expect(screen.queryByText(/Podrás reenviarlo/)).toBeNull();
    expect(screen.getByRole("button", { name: "Reenviar en 0:45" })).toBeDisabled();
    // Audit CA-02 (C01c5): the wait aviso stands after the result card, before the buttons.
    expect(within(screen.getByTestId("auth-actions")).getByTestId("wait-notice")).toBeOnTheScreen();
  });

  it("asks before cancelling the registration", async () => {
    const api = createApiMock();
    const screen = await registerAndCheckEmail(api);
    const openOptions = () =>
      fireEvent.press(screen.getByRole("button", { name: "¿Correo equivocado? Ver opciones" }));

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

    await fireEvent.press(screen.getByRole("button", { name: "¿Correo equivocado? Ver opciones" }));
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
