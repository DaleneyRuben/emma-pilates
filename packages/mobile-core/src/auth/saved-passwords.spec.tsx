import { act, fireEvent, render } from "@testing-library/react-native";

import type { AuthenticationApi } from "./authentication-api";
import { LoginScreen } from "./login-screen";

// A phone with Face ID enrolled: before 340 it kept the phone from saving.
jest.mock("./identity-provider", () => ({
  ...jest.requireActual("./identity-provider"),
  useOptionalMobileIdentity: () => ({ biometrics: { available: true } }),
}));
import { PasswordLinkScreen } from "./password-link-screen";
import { createEmailRequestLog } from "./email-request-log";
import { RegistrationScreen } from "./registration-screen";

function createApiMock(overrides: Partial<AuthenticationApi> = {}): AuthenticationApi {
  return {
    activateAccount: jest.fn(),
    cancelRegistration: jest.fn(),
    completePasswordRecovery: jest.fn(),
    correctRegistrationEmail: jest.fn(),
    inspectLink: jest.fn().mockResolvedValue({ status: "current" }),
    lookUpReferralCode: jest.fn(),
    readRegistrationStatus: jest.fn().mockResolvedValue("pending"),
    register: jest.fn(),
    requestPasswordRecovery: jest.fn(),
    resendRegistrationVerification: jest.fn(),
    verifyClientEmail: jest.fn(),
    ...overrides,
  } as AuthenticationApi;
}

const emailFor = (field: ReturnType<Awaited<ReturnType<typeof render>>["getByLabelText"]>) => {
  expect(field).toHaveProp("textContentType", "username");
  expect(field).toHaveProp("autoComplete", "email");
  expect(field).toHaveProp("importantForAutofill", "yes");
};

// Follow-up 340 (owner approved 2026-12-17, reverses 291's item 5): the phone
// can always save and fill the password, with Face ID or a fingerprint too,
// on Iniciar sesión, Crea tu cuenta, Activar cuenta and Crea una contraseña
// nueva (C01r, C01b11, C21s, E-A01g, E-A06g, E-A06bg).
describe("passwords saved by the phone", () => {
  it("lets the phone fill and save the sign-in, with biometrics too", async () => {
    const screen = await render(<LoginScreen />);

    emailFor(screen.getByLabelText("Correo electrónico"));
    const password = screen.getByLabelText("Contraseña");
    expect(password).toHaveProp("textContentType", "password");
    expect(password).toHaveProp("autoComplete", "current-password");
    expect(password).not.toHaveProp("importantForAutofill", "no");
  });

  // 291's emptied field is gone: the password stays as she typed it while she
  // signs in, so iOS can offer to save it.
  it("leaves the password as typed while she signs in", async () => {
    const onSubmit = jest.fn(() => new Promise<undefined>(() => undefined));
    const screen = await render(<LoginScreen onSubmit={onSubmit} />);
    await fireEvent.changeText(screen.getByLabelText("Correo electrónico"), "lucia@example.com");
    await fireEvent.changeText(screen.getByLabelText("Contraseña"), "emma-local-2026");

    await act(async () => {
      fireEvent.press(screen.getByTestId("login-submit"));
    });

    const field = screen.getByLabelText("Contraseña");
    expect(field).toHaveProp("value", "emma-local-2026");
    expect(field).toHaveProp("secureTextEntry", true);
  });

  it("offers a new password to save on Crea tu cuenta", async () => {
    const screen = await render(
      <RegistrationScreen
        api={createApiMock()}
        emailRequestLog={createEmailRequestLog()}
        onBack={jest.fn()}
        onRegistered={jest.fn()}
      />,
    );

    emailFor(screen.getByLabelText("Correo electrónico"));
    for (const label of ["Contraseña", "Confirmar contraseña"]) {
      expect(screen.getByLabelText(label)).toHaveProp("textContentType", "newPassword");
      expect(screen.getByLabelText(label)).toHaveProp("autoComplete", "new-password");
    }
  });

  it.each([
    ["activate-account", "Crea tu contraseña"],
    ["recover-password", "Crea una contraseña nueva"],
  ] as const)("offers a new password to save from a %s link", async (type, title) => {
    const screen = await render(
      <PasswordLinkScreen
        api={createApiMock()}
        audience="staff"
        intent={{ token: "link-token", type }}
        onLogin={jest.fn()}
        onRecovered={jest.fn()}
        onRequestRecovery={jest.fn()}
      />,
    );

    expect(await screen.findByText(title)).toBeOnTheScreen();
    for (const label of ["Contraseña nueva", "Confirmar contraseña"]) {
      expect(screen.getByLabelText(label)).toHaveProp("textContentType", "newPassword");
      expect(screen.getByLabelText(label)).toHaveProp("autoComplete", "new-password");
    }
  });
});
