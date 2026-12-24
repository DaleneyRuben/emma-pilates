import { fireEvent, render, waitFor, within } from "@testing-library/react-native";

import type { AuthenticationApi } from "./authentication-api";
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

async function openWithCode(api: AuthenticationApi, code: string) {
  const screen = await render(<AuthenticationFlow api={api} />);
  await fireEvent.press(screen.getByRole("button", { name: "Regístrate" }));
  await fireEvent.changeText(screen.getByLabelText("Nombre"), "Sofía Gómez");
  await fireEvent.changeText(screen.getByLabelText("Correo electrónico"), "sofia@example.com");
  await fireEvent.changeText(screen.getByLabelText("Celular"), "70712345");
  await fireEvent.changeText(screen.getByLabelText("Contraseña"), "pilates2026");
  await fireEvent.changeText(screen.getByLabelText("Confirmar contraseña"), "pilates2026");
  await fireEvent.press(screen.getByRole("radio", { name: "Facebook" }));
  await fireEvent.press(screen.getByRole("radio", { name: "Recomendación de una amiga" }));
  await fireEvent.changeText(screen.getByLabelText("Código de tu amiga (opcional)"), code);
  return screen;
}

// Walkthrough n.º 18 (C01b5, C01b6) and n.º 6 (C01b3, C01b4).
describe("«Crea tu cuenta» with a referral code", () => {
  it("shows no example under the code field (§3.2)", async () => {
    const screen = await openWithCode(createApiMock(), "");

    expect(screen.queryByText("Ej.: LUCIA")).toBeNull();
  });

  it("names a friend's code and marks «Recomendación de una amiga» by itself", async () => {
    const lookUpReferralCode = jest.fn().mockResolvedValue({
      code: "LUCIA",
      holderFirstName: "Lucía",
      holderKind: "client",
      status: "valid",
    });
    const api = createApiMock({ lookUpReferralCode });
    const screen = await openWithCode(api, "lucia");

    expect(await screen.findByText("Código de Lucía")).toBeOnTheScreen();
    expect(lookUpReferralCode).toHaveBeenCalledWith("lucia");
    expect(screen.getByRole("radio", { name: "Recomendación de una amiga" })).toBeChecked();
    // C01b5: the marked chip says it; no line under the field repeats it.
    expect(screen.queryByText(/La marcamos/)).toBeNull();

    await fireEvent.press(screen.getByRole("button", { name: "Crear cuenta" }));
    await waitFor(() =>
      expect(api.register).toHaveBeenCalledWith(
        expect.objectContaining({ acquisitionChannel: "friend", referralCode: "lucia" }),
      ),
    );
  });

  // Follow-up 362 (12A): her answer opens the place for the code.
  it("opens only for a friend or a Trainer, each with its own label", async () => {
    const screen = await render(<AuthenticationFlow api={createApiMock()} />);
    await fireEvent.press(screen.getByRole("button", { name: "Regístrate" }));
    expect(screen.queryByText("¿Tienes un código de referido?")).toBeNull();
    expect(screen.queryByTestId("referral-code-block")).toBeNull();

    await fireEvent.press(screen.getByRole("radio", { name: "Una instructora" }));
    expect(screen.getByLabelText("Código de tu instructora (opcional)")).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole("radio", { name: "Recomendación de una amiga" }));
    expect(screen.getByLabelText("Código de tu amiga (opcional)")).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole("radio", { name: "Google" }));
    expect(screen.queryByTestId("referral-code-block")).toBeNull();
  });

  it("keeps a valid code, and sends it, when she changes her answer", async () => {
    const api = createApiMock({
      lookUpReferralCode: jest.fn().mockResolvedValue({
        code: "LUCIA",
        holderFirstName: "Lucía",
        holderKind: "client",
        status: "valid",
      }),
    });
    const screen = await openWithCode(api, "lucia");
    await screen.findByText("Código de Lucía");

    await fireEvent.press(screen.getByRole("radio", { name: "Instagram" }));

    expect(screen.getByRole("radio", { name: "Instagram" })).toBeChecked();
    expect(screen.getByLabelText("Código de tu amiga (opcional)")).toHaveProp("value", "lucia");
    expect(screen.getByText("Código de Lucía")).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("button", { name: "Crear cuenta" }));
    await waitFor(() =>
      expect(api.register).toHaveBeenCalledWith(
        expect.objectContaining({ acquisitionChannel: "instagram", referralCode: "lucia" }),
      ),
    );
  });

  it("closes and sends no code when she changes her answer over one that does not exist", async () => {
    const api = createApiMock({
      lookUpReferralCode: jest.fn().mockResolvedValue({
        code: "LUCIAA",
        holderFirstName: null,
        holderKind: null,
        status: "unknown",
      }),
    });
    const screen = await openWithCode(api, "luciaa");
    await screen.findByText(/No encontramos el código/);

    await fireEvent.press(screen.getByRole("radio", { name: "Instagram" }));

    expect(screen.queryByTestId("referral-code-block")).toBeNull();
    await fireEvent.press(screen.getByRole("button", { name: "Crear cuenta" }));
    await waitFor(() => expect(api.register).toHaveBeenCalled());
    expect(jest.mocked(api.register).mock.calls[0]?.[0]).not.toHaveProperty("referralCode");
  });

  it("closes too when the answer about the code comes after hers", async () => {
    const api = createApiMock({
      lookUpReferralCode: jest.fn().mockResolvedValue({
        code: "LUCIAA",
        holderFirstName: null,
        holderKind: null,
        status: "unknown",
      }),
    });
    const screen = await openWithCode(api, "luciaa");

    await fireEvent.press(screen.getByRole("radio", { name: "Instagram" }));
    expect(screen.getByTestId("referral-code-block")).toBeOnTheScreen();

    await waitFor(() => expect(screen.queryByTestId("referral-code-block")).toBeNull());
  });

  it("marks «Una instructora» for a Trainer's code", async () => {
    const api = createApiMock({
      lookUpReferralCode: jest.fn().mockResolvedValue({
        code: "DANIELA",
        holderFirstName: "Daniela",
        holderKind: "trainer",
        status: "valid",
      }),
    });
    const screen = await openWithCode(api, "DANIELA");

    expect(await screen.findByText("Código de Daniela")).toBeOnTheScreen();
    expect(screen.getByRole("radio", { name: "Una instructora" })).toBeChecked();
  });

  it("flags a code that does not exist before creating the account", async () => {
    const api = createApiMock({
      lookUpReferralCode: jest.fn().mockResolvedValue({
        code: "LUCIAA",
        holderFirstName: null,
        holderKind: null,
        status: "unknown",
      }),
    });
    const screen = await openWithCode(api, "luciaa");

    expect(
      await screen.findByText("No encontramos el código LUCIAA. Revisa cómo lo escribiste."),
    ).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("button", { name: "Crear cuenta" }));

    expect(api.register).not.toHaveBeenCalled();
  });

  it("draws no note under the channel chips for a valid code (C01b5, CW01b)", async () => {
    const api = createApiMock({
      lookUpReferralCode: jest.fn().mockResolvedValue({
        code: "LUCIA",
        holderFirstName: "Lucía",
        holderKind: "client",
        status: "valid",
      }),
    });
    const screen = await openWithCode(api, "lucia");

    await screen.findByText("Código de Lucía");
    expect(
      screen.queryByTestId("acquisition-channel-note-check", { includeHiddenElements: true }),
    ).toBeNull();
  });

  it("draws an alert circle before an unknown code's error (C01b6)", async () => {
    const api = createApiMock({
      lookUpReferralCode: jest.fn().mockResolvedValue({
        code: "LUCIAA",
        holderFirstName: null,
        holderKind: null,
        status: "unknown",
      }),
    });
    const screen = await openWithCode(api, "luciaa");

    await screen.findByText("No encontramos el código LUCIAA. Revisa cómo lo escribiste.");
    expect(
      screen.getByTestId("inline-error-icon-alert", { includeHiddenElements: true }),
    ).toBeOnTheScreen();
  });

  it("keeps «Crear cuenta» and the way to Login at the end of the form, never pinned", async () => {
    const screen = await openWithCode(createApiMock(), "");
    const end = screen.getByTestId("auth-actions");

    expect(within(end).getByRole("button", { name: "Crear cuenta" })).toBeOnTheScreen();
    expect(within(end).getByRole("button", { name: /Inicia sesión/ })).toBeOnTheScreen();
  });
});
