import { fireEvent, render, waitFor } from "@testing-library/react-native";

import type { AuthenticationApi } from "./authentication-api";
import { AuthenticationFlow } from "./authentication-flow";
import type { PendingRegistration } from "./pending-registration-screens";

const day = 24 * 60 * 60 * 1_000;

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
    requestPasswordRecovery: jest.fn(),
    resendRegistrationVerification: jest
      .fn()
      .mockResolvedValue({ status: "verification_required" }),
    verifyClientEmail: jest.fn(),
    ...overrides,
  } as AuthenticationApi;
}

function createStore(stored: PendingRegistration | null) {
  let value = stored;
  return {
    clear: jest.fn(async () => {
      value = null;
    }),
    load: jest.fn(async () => value),
    save: jest.fn(async (pending: PendingRegistration) => {
      value = pending;
    }),
  };
}

const carla: PendingRegistration = {
  email: "carla@example.com",
  pendingExpiresAt: Date.now() + 3 * day,
  registrationContinuation: "continuation",
};

async function signIn(screen: Awaited<ReturnType<typeof render>>, email: string) {
  await fireEvent.changeText(screen.getByLabelText("Correo electrónico"), email);
  await fireEvent.changeText(screen.getByLabelText("Contraseña"), "a password");
  await fireEvent.press(screen.getByRole("button", { name: "Iniciar sesión" }));
}

// Walkthrough n.º 4 (C01e2, C01c2): an unconfirmed email is not «wrong», and
// «Revisa tu correo» learns when the email was confirmed elsewhere.
describe("AuthenticationFlow with an unconfirmed registration", () => {
  async function openLogin(api: AuthenticationApi, onLogin = jest.fn()) {
    const store = createStore(carla);
    const screen = await render(
      <AuthenticationFlow api={api} onLogin={onLogin} pendingRegistrationStore={store} />,
    );
    // «Revisa tu correo» leads to Login with its back control.
    await fireEvent.press(await screen.findByRole("button", { name: "Volver a Iniciar sesión" }));
    return { screen, store };
  }

  // V03-30, option C: she may be new, or have had an account all along. Both
  // read the same, and nothing says an email went out.
  it("speaks to who is new and to who had an account when the pending address is refused", async () => {
    const api = createApiMock();
    const onLogin = jest.fn().mockResolvedValue({ status: "rejected" });
    const { screen } = await openLogin(api, onLogin);

    await signIn(screen, "Carla@Example.com");

    expect(await screen.findByText("¿Cuenta nueva? Confirma tu correo.")).toBeOnTheScreen();
    expect(screen.getByText("¿Ya tenías cuenta? Usa tu contraseña de siempre.")).toBeOnTheScreen();
    expect(screen.queryByText(/[Ee]nviamos/)).toBeNull();
    expect(screen.queryByText("El correo o la contraseña no son correctos.")).toBeNull();

    await fireEvent.press(screen.getByRole("button", { name: "Reenviar" }));

    await waitFor(() =>
      expect(api.resendRegistrationVerification).toHaveBeenCalledWith("continuation"),
    );
    expect(await screen.findByText("Revisa tu correo")).toBeOnTheScreen();
  });

  it("keeps the generic refusal for any other address", async () => {
    const onLogin = jest.fn().mockResolvedValue({ status: "rejected" });
    const { screen } = await openLogin(createApiMock(), onLogin);

    await signIn(screen, "otra@example.com");

    expect(
      await screen.findByText("El correo o la contraseña no son correctos."),
    ).toBeOnTheScreen();
    expect(screen.queryByText("¿Cuenta nueva? Confirma tu correo.")).toBeNull();
    expect(screen.queryByText("¿Ya tenías cuenta? Usa tu contraseña de siempre.")).toBeNull();
  });

  it("leads to Login with a notice once the email was confirmed elsewhere", async () => {
    const api = createApiMock({
      readRegistrationStatus: jest.fn().mockResolvedValue("verified"),
    });
    const store = createStore(carla);
    const screen = await render(
      <AuthenticationFlow api={api} onLogin={jest.fn()} pendingRegistrationStore={store} />,
    );

    expect(await screen.findByText("Tu correo ya está confirmado.")).toBeOnTheScreen();
    expect(api.readRegistrationStatus).toHaveBeenCalledWith("continuation");
    expect(screen.queryByText("Revisa tu correo")).toBeNull();
    // C01c2: the email field already holds the registered address.
    expect(screen.getByTestId("login-email")).toHaveProp("value", "carla@example.com");
    await waitFor(() => expect(store.clear).toHaveBeenCalled());
  });

  it("stays on «Revisa tu correo» while the email waits or the check fails", async () => {
    const api = createApiMock({
      readRegistrationStatus: jest.fn().mockRejectedValue(new Error("offline")),
    });
    const screen = await render(
      <AuthenticationFlow api={api} pendingRegistrationStore={createStore(carla)} />,
    );

    expect(await screen.findByText("Revisa tu correo")).toBeOnTheScreen();
    await waitFor(() => expect(api.readRegistrationStatus).toHaveBeenCalled());
    expect(screen.getByText("Revisa tu correo")).toBeOnTheScreen();
  });

  // Walkthrough n.º 2 (C01c3): Resend reported the verification email
  // bounced, so the address is wrong; a resend there would bounce again.
  it("says the email bounced and offers to change the address", async () => {
    const api = createApiMock({
      readRegistrationStatus: jest.fn().mockResolvedValue("bounced"),
    });
    const screen = await render(
      <AuthenticationFlow api={api} pendingRegistrationStore={createStore(carla)} />,
    );

    // Follow-up 361 (14B): the closed envelope, the address and one way on.
    expect(await screen.findByRole("header", { name: "El correo no llegó" })).toBeOnTheScreen();
    expect(screen.getByTestId("sent-email-closed")).toBeOnTheScreen();
    expect(screen.queryByTestId("sent-email")).toBeNull();
    expect(screen.getByTestId("check-email-bounced")).toHaveTextContent(
      "El correo no llegóNo pudimos entregar el correo acarla@example.com",
    );
    expect(screen.queryByRole("button", { name: "No me llegó" })).toBeNull();

    await fireEvent.press(screen.getByRole("button", { name: "Cambiar correo" }));
    expect(screen.getByRole("header", { name: "Cambiar correo" })).toBeOnTheScreen();
  });
});
