import { fireEvent, render, waitFor } from "@testing-library/react-native";

import { StaffNavigation } from "./navigation";

function createAuthenticationApiMock() {
  return {
    activateAccount: jest.fn(),
    cancelRegistration: jest.fn(),
    completeEmailChange: jest.fn(),
    completePasswordRecovery: jest.fn(),
    correctRegistrationEmail: jest.fn(),
    inspectLink: jest.fn(),
    lookUpReferralCode: jest.fn(),
    readRegistrationStatus: jest.fn().mockResolvedValue("pending"),
    register: jest.fn(),
    requestPasswordRecovery: jest.fn(),
    resendRegistrationVerification: jest.fn(),
    verifyClientEmail: jest.fn(),
  };
}

const defaultProps = {
  authenticationApi: createAuthenticationApiMock(),
  authenticationIntent: null,
  onLogin: jest.fn(),
  onRecoveryCredential: jest.fn(),
};

describe("StaffNavigation", () => {
  it("rejects Client verification links", async () => {
    const authenticationApi = createAuthenticationApiMock();
    const screen = await render(
      <StaffNavigation
        {...defaultProps}
        authenticationApi={authenticationApi}
        authenticationIntent={{
          token: "client-verification-token",
          type: "verify-email",
        }}
      />,
    );

    expect(screen.getByLabelText("Iniciar sesión")).toBeOnTheScreen();
    expect(authenticationApi.verifyClientEmail).not.toHaveBeenCalled();
  });

  it("starts in the Staff authentication flow without Client registration", async () => {
    const screen = await render(<StaffNavigation {...defaultProps} />);

    expect(screen.getByLabelText("Iniciar sesión")).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: "Regístrate" })).not.toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "¿Olvidaste tu contraseña?" })).toBeOnTheScreen();
  });

  it.each([
    ["trainer", "Mi agenda"],
    // E7 pick A: the Assistant opens on «Hoy», with the Client search on top.
    ["assistant", "Buscar por nombre, teléfono o correo"],
    // E-D01: the Administrator's home is «Inicio».
    ["administrator", "Inicio"],
    ["nutritionist", "Mi agenda"],
    // E-K06: the Coordinator opens on her own «Inicio».
    ["coordinator", "Inicio"],
  ] as const)("routes %s to its Staff destination", async (role, label) => {
    const screen = await render(<StaffNavigation {...defaultProps} role={role} />);

    // «Inicio» names both the tab and its screen.
    expect(screen.getAllByLabelText(label)[0]).toBeOnTheScreen();
    expect(screen.queryByLabelText("Iniciar sesión")).not.toBeOnTheScreen();
  });

  // Follow-up 225 §8: Perfil replaces the avatar on every root (owner, 2026-11-02).
  it.each([
    ["trainer", ["Agenda", "Mis pagos", "Perfil"]],
    ["assistant", ["Hoy", "Clientas", "Horario", "Caja", "Perfil"]],
    ["nutritionist", ["Agenda", "Disponibilidad", "Mis pagos", "Perfil"]],
    ["administrator", ["Inicio", "Clientas", "Horario", "Perfil"]],
    ["coordinator", ["Inicio", "Clientas", "Horario", "Mis pagos", "Perfil"]],
  ] as const)("gives %s its own tab bar", async (role, tabs) => {
    const screen = await render(<StaffNavigation {...defaultProps} role={role} />);

    const labels = screen
      .getAllByTestId(/^tab-/)
      .map((tab) => String(tab.props.accessibilityLabel).split(",")[0]);
    expect(labels).toEqual(tabs);
    expect(screen.queryByTestId("account-avatar")).not.toBeOnTheScreen();
  });

  it("does not render Client navigation for a Client identity", async () => {
    const screen = await render(<StaffNavigation {...defaultProps} role="client" />);

    expect(screen.getByLabelText("Iniciar sesión")).toBeOnTheScreen();
    expect(screen.queryByLabelText("Inicio")).not.toBeOnTheScreen();
  });

  // FIX-039: the link the studio's email change sends to the new address
  // opens here, signed in or not, and completes without a session.
  // OQ-9 (a): the button names the role's home; signed out it goes on to Login.
  it.each([
    [undefined, "Continuar"],
    ["trainer", "Ir a mi agenda"],
    ["assistant", "Ir a Hoy"],
    ["administrator", "Ir a Inicio"],
  ] as const)("confirms a new email from its link (role %s)", async (role, done) => {
    const authenticationApi = createAuthenticationApiMock();
    authenticationApi.completeEmailChange.mockResolvedValue({ status: "changed" });
    const link = { token: "change-secret", type: "confirm-email-change" } as const;
    const onHandled = jest.fn();
    const screen = await render(
      <StaffNavigation
        {...defaultProps}
        authenticationApi={authenticationApi}
        authenticationIntent={link}
        onAuthenticationIntentHandled={onHandled}
        role={role}
      />,
    );

    expect(await screen.findByText("Correo confirmado")).toBeOnTheScreen();
    expect(authenticationApi.completeEmailChange).toHaveBeenCalledWith("change-secret");
    await fireEvent.press(screen.getByRole("button", { name: done }));
    expect(screen.queryByText("Correo confirmado")).not.toBeOnTheScreen();
    // Or it would open again after Face ID's own screen (follow-up 377).
    expect(onHandled).toHaveBeenCalledWith(link);
  });

  it("tries the same link again when it is opened again (audit 1-57)", async () => {
    const authenticationApi = createAuthenticationApiMock();
    authenticationApi.completeEmailChange.mockResolvedValue({ status: "changed" });
    const link = () => (
      <StaffNavigation
        {...defaultProps}
        authenticationApi={authenticationApi}
        authenticationIntent={{ token: "change-secret", type: "confirm-email-change" }}
        role="assistant"
      />
    );
    const screen = await render(link());
    await fireEvent.press(await screen.findByRole("button", { name: "Ir a Hoy" }));
    await screen.rerender(link());

    await waitFor(() => expect(authenticationApi.completeEmailChange).toHaveBeenCalledTimes(2));
  });

  it("asks again when an unanswered link is opened again (audit 1-57)", async () => {
    const authenticationApi = createAuthenticationApiMock();
    authenticationApi.completeEmailChange
      .mockRejectedValueOnce(new TypeError("Network request failed"))
      .mockResolvedValueOnce({ status: "changed" });
    const link = () => (
      <StaffNavigation
        {...defaultProps}
        authenticationApi={authenticationApi}
        authenticationIntent={{ token: "change-secret", type: "confirm-email-change" }}
        role="assistant"
      />
    );
    const screen = await render(link());
    expect(await screen.findByText("No pudimos verificar tu enlace")).toBeOnTheScreen();
    await screen.rerender(link());

    expect(await screen.findByText("Correo confirmado")).toBeOnTheScreen();
  });
});
