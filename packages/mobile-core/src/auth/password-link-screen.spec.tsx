import { fireEvent, render, waitFor, within } from "@testing-library/react-native";

import type { AuthenticationApi } from "./authentication-api";
import { AuthenticationFlow } from "./authentication-flow";

type Inspection = Awaited<ReturnType<AuthenticationApi["inspectLink"]>>;

function createApiMock(
  inspection: Inspection,
  overrides: Partial<AuthenticationApi> = {},
): AuthenticationApi {
  return {
    activateAccount: jest.fn().mockResolvedValue({ status: "activated" }),
    cancelRegistration: jest.fn(),
    completePasswordRecovery: jest
      .fn()
      .mockResolvedValue({ credential: "credential", status: "recovered" }),
    correctRegistrationEmail: jest.fn(),
    inspectLink: jest.fn().mockResolvedValue(inspection),
    lookUpReferralCode: jest.fn(),
    readRegistrationStatus: jest.fn().mockResolvedValue("pending"),
    register: jest.fn(),
    requestPasswordRecovery: jest.fn(),
    resendRegistrationVerification: jest.fn(),
    verifyClientEmail: jest.fn(),
    ...overrides,
  } as AuthenticationApi;
}

async function openLink(
  api: AuthenticationApi,
  type: "activate-account" | "recover-password",
  options: { onRecoveryCredential?: jest.Mock; staff?: boolean } = {},
) {
  const screen = await render(
    <AuthenticationFlow
      allowClientRegistration={!options.staff}
      api={api}
      intent={{ token: "link-token", type }}
      onRecoveryCredential={options.onRecoveryCredential}
    />,
  );
  await waitFor(() => expect(api.inspectLink).toHaveBeenCalled());
  return screen;
}

async function typePasswords(
  screen: Awaited<ReturnType<typeof openLink>>,
  password: string,
  confirmation: string,
) {
  await fireEvent.changeText(screen.getByLabelText("Contraseña nueva"), password);
  await fireEvent.changeText(screen.getByLabelText("Confirmar contraseña"), confirmation);
}

describe("Crear contraseña (21, S19)", () => {
  it("activates an invitation and confirms before going to Login", async () => {
    const api = createApiMock({ purpose: "activation", status: "current" });
    const screen = await openLink(api, "activate-account");

    expect(await screen.findByText("Crea tu contraseña")).toBeOnTheScreen();
    // C21, E-A06: no intro under the title.
    expect(screen.queryByText(/Elegir tu contraseña activa/)).toBeNull();
    // §3.2: no hint that repeats the confirm field's label; the rule stays (Q11).
    expect(screen.queryByPlaceholderText("Repite la contraseña")).toBeNull();
    expect(screen.getByPlaceholderText("Mínimo 8 caracteres")).toBeOnTheScreen();
    // Walkthrough n.º 6 and 15: at the end of the form, always on.
    expect(
      within(screen.getByTestId("auth-actions")).getByRole("button", { name: "Activar cuenta" }),
    ).toBeEnabled();

    await typePasswords(screen, "pilates2026", "pilates202");
    expect(
      await screen.findByRole("alert", { name: "Las contraseñas no coinciden." }),
    ).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("button", { name: "Activar cuenta" }));
    expect(api.activateAccount).not.toHaveBeenCalled();

    await typePasswords(screen, "pilates2026", "pilates2026");
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Activar cuenta" })).not.toBeDisabled(),
    );
    await fireEvent.press(screen.getByRole("button", { name: "Activar cuenta" }));

    expect(await screen.findByText("Tu cuenta está activa")).toBeOnTheScreen();
    expect(screen.getByText("Tu correo quedó verificado.")).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("button", { name: "Ir a iniciar sesión" }));
    expect(screen.getByRole("button", { name: "Iniciar sesión" })).toBeOnTheScreen();
  });

  it("saves a recovered password and hands over the new credential", async () => {
    const onRecoveryCredential = jest.fn();
    const api = createApiMock({ purpose: "password_recovery", status: "current" });
    const screen = await openLink(api, "recover-password", { onRecoveryCredential });

    expect(await screen.findByText("Crea una contraseña nueva")).toBeOnTheScreen();
    expect(screen.queryByText("Elige una contraseña nueva para tu cuenta.")).toBeNull();
    await typePasswords(screen, "pilates2026", "pilates2026");
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Guardar contraseña" })).not.toBeDisabled(),
    );
    await fireEvent.press(screen.getByRole("button", { name: "Guardar contraseña" }));

    await waitFor(() => expect(onRecoveryCredential).toHaveBeenCalledWith("credential"));
  });

  // E-A06e: on the staff's white sheet the failure fills rosa 50; the client's
  // form on the ground keeps the white box.
  it.each([
    [false, "#FFFBFB"],
    [true, "#FEF6F2"],
  ])("says a failed save on the form alert (staff %s)", async (staff, fill) => {
    const api = createApiMock(
      { purpose: "password_recovery", status: "current" },
      { completePasswordRecovery: jest.fn().mockRejectedValue(new Error("offline")) },
    );
    const screen = await openLink(api, "recover-password", { staff });

    expect(await screen.findByText("Crea una contraseña nueva")).toBeOnTheScreen();
    await typePasswords(screen, "pilates2026", "pilates2026");
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Guardar contraseña" })).not.toBeDisabled(),
    );
    await fireEvent.press(screen.getByRole("button", { name: "Guardar contraseña" }));

    expect(await screen.findByTestId("form-alert")).toHaveStyle({ backgroundColor: fill });
  });

  it.each([
    [false, "Pide al estudio una invitación nueva."],
    [true, "Pide a administración una invitación nueva."],
  ])("explains an expired invitation (staff %s)", async (staff, explanation) => {
    const api = createApiMock({ purpose: "activation", status: "expired" });
    const screen = await openLink(api, "activate-account", { staff });

    expect(await screen.findByText("Este enlace ya no es válido")).toBeOnTheScreen();
    expect(screen.getByText(explanation)).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Ir a iniciar sesión" })).toBeOnTheScreen();
  });

  it.each([
    [false, "Pasaron 30 días sin activarla. Pide al estudio una nueva."],
    [true, "Pasaron 30 días. Pide a administración una invitación nueva."],
  ])("explains a removed invitation (staff %s)", async (staff, explanation) => {
    const api = createApiMock({ purpose: "activation", status: "removed" });
    const screen = await openLink(api, "activate-account", { staff });

    expect(await screen.findByText("Esta invitación ya no está activa")).toBeOnTheScreen();
    expect(screen.getByText(explanation)).toBeOnTheScreen();
  });

  it("sends an expired recovery link back to the recovery request", async () => {
    const api = createApiMock({ purpose: "password_recovery", status: "expired" });
    const screen = await openLink(api, "recover-password");

    expect(await screen.findByText("Este enlace ya no es válido")).toBeOnTheScreen();
    // C21e: the title alone, no explanation and no result disc.
    expect(screen.queryByText(/sirven una sola vez/)).toBeNull();
    expect(screen.queryByTestId("outcome-badge", { includeHiddenElements: true })).toBeNull();
    expect(screen.getByRole("button", { name: "Ir a iniciar sesión" })).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("button", { name: "Pedir un enlace nuevo" }));

    expect(screen.getByRole("button", { name: "Enviar enlace" })).toBeOnTheScreen();
  });
});

// C21a / E-A06a: while the link is checked, the form's shape in rosa 200
// under the sentence, announced as «Cargando».
describe("Comprobando enlace", () => {
  it.each([false, true])(
    "draws the form skeleton while the link is checked (staff %s)",
    async (staff) => {
      const api = createApiMock({ purpose: "activation", status: "current" });
      (api.inspectLink as jest.Mock).mockReturnValue(new Promise(() => {}));
      const screen = await openLink(api, "activate-account", { staff });

      // C21a, E-A06a: the spinner alone, no sentence.
      expect(screen.queryByText("Estamos comprobando tu enlace seguro.")).toBeNull();
      const loading = screen.getByRole("progressbar", { name: "Cargando" });
      expect(within(loading).getAllByTestId("skeleton-field")).toHaveLength(2);
      expect(within(loading).getByTestId("skeleton-button")).toBeOnTheScreen();
    },
  );
});
