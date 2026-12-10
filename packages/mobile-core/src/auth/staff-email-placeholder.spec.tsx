import { fireEvent, render } from "@testing-library/react-native";

import type { AuthenticationApi } from "./authentication-api";
import { AuthenticationFlow } from "./authentication-flow";

const api = {
  requestPasswordRecovery: jest.fn().mockResolvedValue({ status: "accepted" }),
} as unknown as AuthenticationApi;

const emailField = (screen: Awaited<ReturnType<typeof render>>) =>
  screen.getByLabelText("Correo electrónico");

// Design principles §3.2 (2026-12-09): no example under or inside the email
// field, on Login or on recovery (C20, E-A04).
describe("No email example on Login or recovery", () => {
  it.each([
    ["the Staff app", false, "tu@emmapilates.bo"],
    ["the Client app", true, "tu@correo.com"],
  ])("shows %s no example", async (_app, client, example) => {
    const screen = await render(<AuthenticationFlow allowClientRegistration={client} api={api} />);

    expect(emailField(screen)).not.toHaveProp("placeholder", example);
    expect(screen.queryByText(`Ej.: ${example}`)).toBeNull();
    await fireEvent.press(screen.getByRole("button", { name: "¿Olvidaste tu contraseña?" }));
    expect(emailField(screen)).not.toHaveProp("placeholder", example);
    expect(screen.queryByText(`Ej.: ${example}`)).toBeNull();
    expect(screen.queryByText(/^Ej\.:/)).toBeNull();
  });
});
