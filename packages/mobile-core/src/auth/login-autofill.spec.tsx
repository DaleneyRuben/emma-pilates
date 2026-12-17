import { act, fireEvent, render } from "@testing-library/react-native";
import { StyleSheet } from "react-native";

import { LoginScreen } from "./login-screen";

// Walkthrough n.º 5 (C01q, C01r): on a phone that can use Face ID or a
// fingerprint, Login offers only that after the first sign-in, never the
// system's «Save password?» on top of it. Without biometrics the system may
// keep offering to save the password.
describe("Login and the system's password autofill", () => {
  it("turns autofill and saving off where biometrics can be used", async () => {
    const screen = await render(<LoginScreen passwordAutofill={false} />);

    for (const label of ["Correo electrónico", "Contraseña"]) {
      expect(screen.getByLabelText(label)).toHaveProp("autoComplete", "off");
      expect(screen.getByLabelText(label)).toHaveProp("textContentType", "none");
      expect(screen.getByLabelText(label)).toHaveProp("importantForAutofill", "no");
    }
  });

  it("keeps autofill where the phone has no biometrics", async () => {
    const screen = await render(<LoginScreen passwordAutofill />);

    expect(screen.getByLabelText("Correo electrónico")).toHaveProp("autoComplete", "email");
    expect(screen.getByLabelText("Contraseña")).toHaveProp("autoComplete", "current-password");
    expect(screen.getByLabelText("Contraseña")).not.toHaveProp("importantForAutofill", "no");
  });

  // Testing session (#5, iOS 26): iOS still offers «Save Password?» when a
  // filled password field leaves the screen after a sign-in, autofill off or
  // not, so the secure field is emptied as she signs in. Owner (2026-12-17,
  // AFT-047): it must not look erased: it shows as many dots, read-only and no
  // longer a password field, and her password comes back if refused.
  it("keeps the password looking filled, not as a password field, while she signs in", async () => {
    let answer: (result: { status: "rejected" } | undefined) => void = () => undefined;
    const onSubmit = jest.fn(
      () => new Promise<{ status: "rejected" } | undefined>((resolve) => (answer = resolve)),
    );
    const screen = await render(<LoginScreen onSubmit={onSubmit} passwordAutofill={false} />);
    await fireEvent.changeText(screen.getByLabelText("Correo electrónico"), "lucia@example.com");
    await fireEvent.changeText(screen.getByLabelText("Contraseña"), "emma-local-2026");

    await act(async () => {
      fireEvent.press(screen.getByTestId("login-submit"));
    });

    expect(onSubmit).toHaveBeenCalledWith({
      email: "lucia@example.com",
      password: "emma-local-2026",
    });
    const signingIn = screen.getByLabelText("Contraseña");
    expect(signingIn).toHaveProp("value", "•".repeat("emma-local-2026".length));
    expect(signingIn).toHaveProp("secureTextEntry", false);
    expect(signingIn).toHaveProp("editable", false);
    expect(screen.getByRole("button", { name: "Mostrar contraseña" })).toBeOnTheScreen();
    await act(async () => answer({ status: "rejected" }));
    const refused = screen.getByLabelText("Contraseña");
    expect(refused).toHaveProp("value", "emma-local-2026");
    expect(refused).toHaveProp("secureTextEntry", true);
    expect(refused).not.toHaveProp("editable", false);
  });

  // Third review of PR #458: a sign-in the server accepts may still leave her
  // on Login (an Account of the other app). The field never stays locked as
  // dots: it is empty and can be typed in again, as before AFT-047.
  it("frees the field if she is still on Login after the sign-in answers", async () => {
    const onSubmit = jest.fn(() => Promise.resolve(undefined));
    const screen = await render(<LoginScreen onSubmit={onSubmit} passwordAutofill={false} />);
    await fireEvent.changeText(screen.getByLabelText("Correo electrónico"), "lucia@example.com");
    await fireEvent.changeText(screen.getByLabelText("Contraseña"), "emma-local-2026");

    await act(async () => {
      fireEvent.press(screen.getByTestId("login-submit"));
    });

    const field = screen.getByLabelText("Contraseña");
    expect(field).toHaveProp("value", "");
    expect(field).not.toHaveProp("editable", false);
    expect(field).toHaveProp("secureTextEntry", true);
  });

  // The dots are her password's stand-in, never the italic example's face.
  it("draws the dots in the field's own face while she signs in", async () => {
    const onSubmit = jest.fn(() => new Promise<undefined>(() => undefined));
    const screen = await render(<LoginScreen onSubmit={onSubmit} passwordAutofill={false} />);
    await fireEvent.changeText(screen.getByLabelText("Correo electrónico"), "lucia@example.com");
    await fireEvent.changeText(screen.getByLabelText("Contraseña"), "emma-local-2026");
    const typedStyle = StyleSheet.flatten(screen.getByLabelText("Contraseña").props.style);

    await act(async () => {
      fireEvent.press(screen.getByTestId("login-submit"));
    });

    const maskedStyle = StyleSheet.flatten(screen.getByLabelText("Contraseña").props.style);
    expect(maskedStyle.fontFamily).toBe(typedStyle.fontFamily);
    expect(maskedStyle.fontStyle).toBe(typedStyle.fontStyle);
  });

  it("leaves the password alone where the phone has no biometrics", async () => {
    const onSubmit = jest.fn(() => new Promise<undefined>(() => undefined));
    const screen = await render(<LoginScreen onSubmit={onSubmit} passwordAutofill />);
    await fireEvent.changeText(screen.getByLabelText("Correo electrónico"), "lucia@example.com");
    await fireEvent.changeText(screen.getByLabelText("Contraseña"), "emma-local-2026");

    await act(async () => {
      fireEvent.press(screen.getByTestId("login-submit"));
    });

    expect(screen.getByLabelText("Contraseña")).toHaveProp("value", "emma-local-2026");
  });
});
