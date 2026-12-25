import { fireEvent, render } from "@testing-library/react-native";

import { AuthenticationApiError, type AuthenticationApi } from "./authentication-api";
import { colors } from "../ui/tokens";
import { AuthenticationFlow } from "./authentication-flow";

function createApiMock(overrides: Partial<AuthenticationApi> = {}): AuthenticationApi {
  return {
    activateAccount: jest.fn(),
    cancelRegistration: jest.fn(),
    completePasswordRecovery: jest.fn(),
    correctRegistrationEmail: jest.fn(),
    inspectLink: jest.fn(),
    lookUpReferralCode: jest.fn(),
    readRegistrationStatus: jest.fn().mockResolvedValue("pending"),
    register: jest.fn(),
    requestPasswordRecovery: jest.fn().mockResolvedValue({ status: "accepted" }),
    resendRegistrationVerification: jest.fn(),
    verifyClientEmail: jest.fn(),
    ...overrides,
  } as AuthenticationApi;
}

async function requestLink(api: AuthenticationApi, staff = false) {
  const screen = await render(<AuthenticationFlow allowClientRegistration={!staff} api={api} />);
  await fireEvent.press(screen.getByRole("button", { name: "¿Olvidaste tu contraseña?" }));
  return screen;
}

describe("Recuperar contraseña (20, S18)", () => {
  it("confirms neutrally with the address, the 30 minutes, and the spam hint", async () => {
    const api = createApiMock();
    const screen = await requestLink(api);

    // C20, E-A04: no intro; the field and the button say it.
    expect(screen.queryByText(/Te enviaremos un enlace/)).toBeNull();
    await fireEvent.changeText(screen.getByLabelText("Correo electrónico"), "ana.paz@example.com");
    await fireEvent.press(screen.getByRole("button", { name: "Enviar enlace" }));

    expect(api.requestPasswordRecovery).toHaveBeenCalledWith("ana.paz@example.com");
    expect(screen.getByText("Revisa tu correo")).toBeOnTheScreen();
    expect(
      screen.getByText("Si hay una cuenta con ana.paz@example.com, te enviamos un enlace."),
    ).toBeOnTheScreen();
    expect(screen.getByText("Vence en 30 minutos. Si no llega, revisa spam.")).toBeOnTheScreen();
    // C20b, E-A05: the way back is the header's alone.
    expect(screen.queryByRole("button", { name: "Volver a iniciar sesión" })).toBeNull();
    await fireEvent.press(screen.getByRole("button", { name: /^Volver/ }));
    expect(screen.getByRole("button", { name: "Iniciar sesión" })).toBeOnTheScreen();
  });

  it("goes back to Login from the header arrow", async () => {
    const screen = await requestLink(createApiMock());

    await fireEvent.press(screen.getByRole("button", { name: /^Volver/ }));

    expect(screen.getByRole("button", { name: "Iniciar sesión" })).toBeOnTheScreen();
  });

  it("shows a device or network limit with the server wait", async () => {
    const api = createApiMock({
      requestPasswordRecovery: jest
        .fn()
        .mockRejectedValue(new AuthenticationApiError("limited", 429, "rate_limit_exceeded", 52)),
    });
    const screen = await requestLink(api);

    await fireEvent.changeText(screen.getByLabelText("Correo electrónico"), "ana.paz@example.com");
    await fireEvent.press(screen.getByRole("button", { name: "Enviar enlace" }));

    expect(
      screen.getByRole("alert", {
        name: "Demasiadas solicitudes. Si ya recibiste un enlace, sigue sirviendo.",
      }),
    ).toBeOnTheScreen();
    // Audit 2-94 (P20): waiting is not an error.
    expect(screen.getByRole("alert")).toHaveStyle({ color: colors.text });
    expect(screen.getByText("Podrás pedirlo en 0:52.")).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Enviar enlace" })).toBeDisabled();
    // C20l, E-A04b: no body link under the button.
    expect(screen.queryByRole("button", { name: "Volver a iniciar sesión" })).toBeNull();
  });

  // C20c: the client's failure is the danger aviso; the staff's E-A04c keeps
  // the plain line with its alert.
  it.each([
    [false, 1],
    [true, 0],
  ])("says a failed request on the form alert (staff %s)", async (staff, alerts) => {
    const api = createApiMock({
      requestPasswordRecovery: jest.fn().mockRejectedValue(new Error("offline")),
    });
    const screen = await requestLink(api, staff);

    await fireEvent.changeText(screen.getByLabelText("Correo electrónico"), "ana.paz@example.com");
    await fireEvent.press(screen.getByRole("button", { name: "Enviar enlace" }));

    expect(
      await screen.findByText("No pudimos enviar el enlace. Inténtalo de nuevo."),
    ).toBeOnTheScreen();
    expect(screen.queryAllByTestId("form-alert")).toHaveLength(alerts);
  });

  it("names the team access on the Staff Login and recovery", async () => {
    const screen = await render(
      <AuthenticationFlow allowClientRegistration={false} api={createApiMock()} />,
    );

    expect(screen.getByText("Acceso del equipo")).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("button", { name: "¿Olvidaste tu contraseña?" }));
    expect(screen.getByText("Acceso del equipo")).toBeOnTheScreen();
  });
});
