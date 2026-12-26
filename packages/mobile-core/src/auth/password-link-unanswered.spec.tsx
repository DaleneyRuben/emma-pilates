import { fireEvent, render } from "@testing-library/react-native";

import { type AuthenticationApi, AuthenticationApiError } from "./authentication-api";
import { AuthenticationFlow } from "./authentication-flow";

const offline = new TypeError("Network request failed");
const serverDown = new AuthenticationApiError("failed", 503, null, 0);

const open = (
  api: Partial<AuthenticationApi>,
  type: "activate-account" | "recover-password",
  staff = false,
) =>
  render(
    <AuthenticationFlow
      allowClientRegistration={!staff}
      api={api as AuthenticationApi}
      intent={{ token: "link-token", type }}
    />,
  );

// 1-57: without a connection, or with the server down, a good link was
// announced as «Este enlace ya no es válido», with no way to try again.
describe("a password link that gets no answer", () => {
  it.each([
    ["activate-account", "activation", offline, false, "Crea tu contraseña"],
    ["activate-account", "activation", serverDown, true, "Crea tu contraseña"],
    ["recover-password", "password_recovery", serverDown, false, "Crea una contraseña nueva"],
  ] as const)("offers «Reintentar» (%s, %s)", async (type, purpose, failure, staff, form) => {
    const inspectLink = jest
      .fn()
      .mockRejectedValueOnce(failure)
      .mockResolvedValueOnce({ purpose, status: "current" });
    const screen = await open({ inspectLink }, type, staff);

    expect(await screen.findByText("No pudimos verificar tu enlace")).toBeOnTheScreen();
    expect(screen.getByText("Revisa tu conexión.")).toBeOnTheScreen();
    expect(screen.queryByText("Este enlace ya no es válido")).toBeNull();

    await fireEvent.press(screen.getByRole("button", { name: "Reintentar" }));

    expect(await screen.findByText(form)).toBeOnTheScreen();
  });

  it("still calls a malformed link not valid", async () => {
    const refused = new AuthenticationApiError("refused", 400, "validation_failed", 0);
    const screen = await open(
      { inspectLink: jest.fn().mockRejectedValue(refused) },
      "activate-account",
    );
    expect(await screen.findByText("Este enlace ya no es válido")).toBeOnTheScreen();
  });

  it("does not ask for a new invitation when the lost save may have activated her", async () => {
    const activateAccount = jest
      .fn()
      .mockRejectedValueOnce(offline)
      .mockResolvedValueOnce({ status: "expired" });
    const inspectLink = jest.fn().mockResolvedValue({ purpose: "activation", status: "current" });
    const screen = await open({ activateAccount, inspectLink }, "activate-account");
    await screen.findByText("Crea tu contraseña");
    await fireEvent.changeText(screen.getByLabelText("Contraseña nueva"), "una-clave-larga");
    await fireEvent.changeText(screen.getByLabelText("Confirmar contraseña"), "una-clave-larga");
    await fireEvent.press(screen.getByRole("button", { name: "Activar cuenta" }));
    await screen.findByText("No pudimos guardar la contraseña. Inténtalo de nuevo.");
    await fireEvent.press(screen.getByRole("button", { name: "Activar cuenta" }));

    expect(await screen.findByText("Enlace ya utilizado")).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Ir a iniciar sesión" })).toBeOnTheScreen();
  });
});
