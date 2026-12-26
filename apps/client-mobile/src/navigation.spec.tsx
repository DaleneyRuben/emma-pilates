import { colors } from "@pilates/mobile-core";
import { fireEvent, render, within } from "@testing-library/react-native";

import { ClientNavigation } from "./navigation";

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

describe("ClientNavigation", () => {
  it("starts in the Client authentication flow", async () => {
    const screen = await render(<ClientNavigation {...defaultProps} />);

    expect(screen.getByLabelText("Iniciar sesión")).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Regístrate" })).toBeOnTheScreen();
  });

  it("submits email and password through the Client Login boundary", async () => {
    const onLogin = jest.fn().mockResolvedValue(undefined);
    const screen = await render(<ClientNavigation {...defaultProps} onLogin={onLogin} />);

    await fireEvent.changeText(screen.getByLabelText("Correo electrónico"), "ana@example.com");
    await fireEvent.changeText(screen.getByLabelText("Contraseña"), "local password");
    await fireEvent.press(screen.getByRole("button", { name: "Iniciar sesión" }));

    expect(onLogin).toHaveBeenCalledWith({
      email: "ana@example.com",
      password: "local password",
    });
  });

  it("renders the authenticated Client tabs", async () => {
    const screen = await render(<ClientNavigation {...defaultProps} role="client" />);

    expect(screen.getByRole("tab", { name: "Inicio" })).toBeOnTheScreen();
    expect(screen.queryByLabelText("Iniciar sesión")).not.toBeOnTheScreen();
  });

  // Rosa Emma: the open tab is a 600 pill with a white icon and label; the
  // label keeps its weight and never drops under 12 pt (follow-up 285).
  // Redesign (rule 5): the open tab's icon is white in its 600 disc; every
  // label stays rosa profundo, the open one in `pastilla`, the others in `pestana`.
  it("draws the open tab's icon white in its disc and every label in rosa profundo", async () => {
    const screen = await render(<ClientNavigation {...defaultProps} role="client" />);
    const icon = (name: string) =>
      screen.getByTestId(`client-tab-icon-${name}`, { includeHiddenElements: true });

    expect(icon("home")).toHaveProp("stroke", "#93615D");
    // The boards: 22 points and a stroke of 1.7, as in the Staff app.
    expect(icon("home")).toHaveProp("strokeWidth", 1.7);
    expect(icon("home")).toHaveProp("width", 22);
    for (const name of ["booking", "bookings", "profile"]) {
      expect(icon(name)).toHaveProp("stroke", colors.text);
    }
    const tabLabel = (name: string) =>
      within(screen.getByRole("tab", { name: new RegExp(`^${name}$`) })).getByText(name);
    expect(tabLabel("Inicio")).toHaveStyle({
      color: "#93615D",
      fontFamily: "FiraSans_600SemiBold",
      fontSize: 14,
    });
    expect(tabLabel("Reservar")).toHaveStyle({
      color: colors.text,
      fontFamily: "FiraSans_500Medium",
      fontSize: 14,
    });
  });

  it("does not render Staff navigation for a Staff identity", async () => {
    const screen = await render(<ClientNavigation {...defaultProps} role="trainer" />);

    expect(screen.getByLabelText("Iniciar sesión")).toBeOnTheScreen();
    expect(screen.queryByLabelText("Mi agenda")).not.toBeOnTheScreen();
  });
});
