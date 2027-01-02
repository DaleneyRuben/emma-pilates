import { fireEvent, render } from "@testing-library/react-native";

import type { AuthenticationApi } from "./authentication-api";
import { AuthenticationFlow } from "./authentication-flow";

const api = {
  register: jest.fn().mockResolvedValue({
    email: "lucia@example.com",
    registrationContinuation: "continuation",
    status: "verification_required",
  }),
  requestPasswordRecovery: jest.fn().mockResolvedValue({ status: "accepted" }),
} as unknown as AuthenticationApi;

// C01b, C20b: one way back, the header's.
describe("the access pages' links", () => {
  // UI audit, CLI-047: the header's way back was there twice.
  it("leaves «Crea tu cuenta» with the header's way back alone", async () => {
    const screen = await render(<AuthenticationFlow allowClientRegistration api={api} />);
    await fireEvent.press(screen.getByRole("button", { name: "Regístrate" }));

    expect(screen.queryByText("Inicia sesión")).toBeNull();
    expect(screen.getAllByRole("button", { name: "Volver a Iniciar sesión" })).toHaveLength(1);
  });

  it("draws no body link after C20b's send, only the header's way back", async () => {
    const screen = await render(<AuthenticationFlow allowClientRegistration api={api} />);
    await fireEvent.press(screen.getByRole("button", { name: "¿Olvidaste tu contraseña?" }));
    await fireEvent.changeText(screen.getByTestId("recovery-email"), "lucia@example.com");
    await fireEvent.press(screen.getByTestId("recovery-submit"));

    expect(await screen.findByText("Revisa tu correo")).toBeOnTheScreen();
    expect(screen.queryByTestId("recovery-back")).toBeNull();
    expect(screen.getByRole("button", { name: "Volver a Iniciar sesión" })).toBeOnTheScreen();
  });
});
