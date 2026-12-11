import { fireEvent, render } from "@testing-library/react-native";
import { StyleSheet, type StyleProp, type ViewStyle } from "react-native";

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

const background = (node: { props: { style?: StyleProp<ViewStyle> } }) =>
  StyleSheet.flatten(node.props.style)?.backgroundColor;

// Redesign C01b, C01c, C20b (kit `enlace`): the links under the actions stand
// plain on the ground, with no white capsule behind them.
describe("the access pages' links", () => {
  it("draws «Inicia sesión» alone as a plain 44 pt row (C01b)", async () => {
    const screen = await render(<AuthenticationFlow allowClientRegistration api={api} />);
    await fireEvent.press(screen.getByRole("button", { name: "Regístrate" }));

    const row = screen.getByTestId("registration-login-link");
    expect(screen.queryByText("¿Ya tienes una cuenta?")).toBeNull();
    expect(background(row)).toBeUndefined();
    expect(StyleSheet.flatten(row.props.style)).toMatchObject({ minHeight: 44 });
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
