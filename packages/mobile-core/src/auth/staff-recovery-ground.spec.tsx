import { fireEvent, render } from "@testing-library/react-native";
import { Dimensions, StyleSheet } from "react-native";

import { AuthenticationApiError, type AuthenticationApi } from "./authentication-api";
import { AuthenticationFlow } from "./authentication-flow";

function windowWidth(width: number) {
  jest.spyOn(Dimensions, "get").mockReturnValue({ fontScale: 1, height: 1194, scale: 2, width });
}

afterEach(() => jest.restoreAllMocks());

async function openStaffRecovery(api: Partial<AuthenticationApi> = {}) {
  const screen = await render(
    <AuthenticationFlow allowClientRegistration={false} api={api as AuthenticationApi} />,
  );
  await fireEvent.press(screen.getByRole("button", { name: "¿Olvidaste tu contraseña?" }));
  return screen;
}

// E-A04, E-A04b, E-A04T: the staff recovery form stands on the ground with
// no card, its wait notice white with a rosa 200 rule, and on a tablet only
// the form sits in the centred 480 pt column under a full-width header.
describe("Recuperar contraseña for the team", () => {
  it("stands the capsule, sentence, field and button on the ground", async () => {
    windowWidth(390);
    const screen = await openStaffRecovery();

    const panel = screen.getByTestId("authentication-panel");
    expect(StyleSheet.flatten(panel.props.style).backgroundColor).toBeUndefined();
    expect(panel).toContainElement(screen.getByText("Acceso del equipo"));
    expect(screen.getByTestId("screen-header")).not.toContainElement(
      screen.getByText("Acceso del equipo"),
    );
  });

  it("draws the wait notice white with a rosa 200 rule (E-A04b)", async () => {
    windowWidth(390);
    const screen = await openStaffRecovery({
      requestPasswordRecovery: jest
        .fn()
        .mockRejectedValue(new AuthenticationApiError("limited", 429, "rate_limit_exceeded", 45)),
    });
    await fireEvent.changeText(screen.getByLabelText("Correo electrónico"), "ana@emma.bo");
    await fireEvent.press(screen.getByRole("button", { name: "Enviar enlace" }));

    expect(screen.getByTestId("wait-notice")).toHaveStyle({
      backgroundColor: "#FFFBFB",
      borderColor: "#E7CCBF",
      borderRadius: 14,
      borderWidth: 1,
    });
  });

  it("keeps the header full width and the form in a 480 pt column (E-A04T)", async () => {
    windowWidth(834);
    const screen = await openStaffRecovery();

    const widths: unknown[] = [];
    for (let node = screen.getByTestId("screen-header").parent; node; node = node.parent) {
      widths.push(StyleSheet.flatten(node.props.style)?.maxWidth);
    }
    expect(widths).not.toContain(480);
    expect(screen.getByTestId("authentication-panel")).toHaveStyle({
      alignSelf: "center",
      maxWidth: 480,
    });
  });
});
