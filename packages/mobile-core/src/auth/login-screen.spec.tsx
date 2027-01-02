import { act, fireEvent, render, waitFor } from "@testing-library/react-native";

import { SafeAreaProvider } from "react-native-safe-area-context";

import { LoginScreen } from "./login-screen";

async function submitLogin(onSubmit: jest.Mock) {
  const screen = await render(<LoginScreen onSubmit={onSubmit} />);

  await fireEvent.changeText(screen.getByLabelText("Correo electrónico"), "ana@example.com");
  await fireEvent.changeText(screen.getByLabelText("Contraseña"), "local password");
  await fireEvent.press(screen.getByRole("button", { name: "Iniciar sesión" }));

  return screen;
}

describe("LoginScreen", () => {
  // 1-28: the server down or out of reach ended with nothing said.
  it("says it could not sign in when the request gets no answer", async () => {
    const failure = "No pudimos entrar. Revisa tu conexión.";
    const onSubmit = jest.fn().mockRejectedValueOnce(new Error("Login failed with 500"));
    const screen = await submitLogin(onSubmit);

    expect(await screen.findByText(failure)).toBeOnTheScreen();
    expect(screen.getByLabelText("Correo electrónico")).toHaveProp("value", "ana@example.com");

    onSubmit.mockResolvedValueOnce({ status: "rejected" });
    await fireEvent.press(screen.getByRole("button", { name: "Iniciar sesión" }));
    await waitFor(() => expect(screen.queryByText(failure)).toBeNull());
    expect(screen.getByText("El correo o la contraseña no son correctos.")).toBeOnTheScreen();
  });

  // Follow-up 288 A (owner 2026-11-21): the studio's logo names the screen,
  // «Emma Pilates Studio» to a screen reader, with no tagline.
  it("names Emma Pilates Studio with the logo, without the tagline", async () => {
    const screen = await render(<LoginScreen onSubmit={jest.fn()} />);

    expect(screen.getByRole("image", { name: "Emma Pilates Studio" })).toBeOnTheScreen();
    expect(screen.queryByText("Movimiento · Equilibrio · Bienestar")).toBeNull();
  });

  // Audit 5-13: with the form raised on an iPad, a strip of the ground cut the
  // white sheet in two. The white hangs from the form's end, wherever it is.
  it("hangs the sheet's white from the end of the form", async () => {
    const screen = await render(<LoginScreen onSubmit={jest.fn()} />);

    const tail = screen.getByTestId("login-sheet-tail", { includeHiddenElements: true });
    expect(tail).toHaveStyle({ height: 0 });
    expect(tail.parent).toBe(screen.getByTestId("login-form"));
    expect(tail.children[0]).toHaveStyle({
      backgroundColor: "#FFFDFA",
      maxWidth: 560,
      position: "absolute",
      top: 0,
    });
  });

  it("keeps the ground whole while the phone asks for a face", async () => {
    const screen = await render(
      <LoginScreen
        biometricLock={{
          autoPrompt: true,
          error: null,
          onUnlock: () => new Promise(() => undefined),
          onUseAnotherAccount: jest.fn(),
        }}
        onSubmit={jest.fn()}
      />,
    );

    expect(screen.queryByTestId("login-sheet-tail", { includeHiddenElements: true })).toBeNull();
  });

  // Audit row 34 (board C01): the button stands 30 pt under the fields, and a
  // rosa 100 hairline sits 4 pt above «¿No tienes una cuenta?».
  it("spaces the button and the sign-up prompt as the board does", async () => {
    const screen = await render(<LoginScreen onRegister={jest.fn()} onSubmit={jest.fn()} />);

    expect(screen.getByTestId("login-before-submit")).toHaveStyle({ height: 2 });
    expect(screen.getByTestId("login-register")).toHaveStyle({
      paddingTop: 4,
    });
  });

  // Follow-up 288 A: the logo on the 200 band fills the top (the team's with
  // its capsule) and the form sits in a white sheet anchored to the bottom,
  // «Regístrate» inside it, so the lower half is never empty.
  it("draws the logo on the band and the form in a sheet at the bottom", async () => {
    for (const teamAccess of [false, true]) {
      const screen = await render(
        <LoginScreen
          onRegister={teamAccess ? undefined : jest.fn()}
          onSubmit={jest.fn()}
          teamAccess={teamAccess}
        />,
      );
      const hero = screen.getByTestId("login-hero");
      const sheet = screen.getByTestId("login-sheet");
      expect(hero).toHaveStyle({ flexGrow: 1 });
      expect(hero).toContainElement(screen.getByRole("image", { name: "Emma Pilates Studio" }));
      expect(sheet).toHaveStyle({ backgroundColor: "#FFFDFA", borderTopLeftRadius: 28 });
      expect(sheet).toContainElement(screen.getByTestId("login-submit"));
      expect(hero).not.toContainElement(screen.getByTestId("login-submit"));
      if (teamAccess) {
        expect(hero).toContainElement(screen.getByText("Acceso del equipo"));
      } else {
        expect(sheet).toContainElement(screen.getByText("¿No tienes una cuenta?"));
      }
      await screen.unmount();
    }
  });

  // Follow-up 288 A: the sheet reaches the bottom edge and keeps the home
  // indicator clear itself; on a tablet it stays a 560 pt column.
  it("pads the sheet past the bottom inset and keeps it a column", async () => {
    const screen = await render(
      <SafeAreaProvider
        initialMetrics={{
          frame: { height: 874, width: 402, x: 0, y: 0 },
          insets: { bottom: 34, left: 0, right: 0, top: 62 },
        }}
      >
        <LoginScreen onSubmit={jest.fn()} />
      </SafeAreaProvider>,
    );

    expect(screen.getByTestId("login-sheet")).toHaveStyle({
      maxWidth: 560,
      paddingBottom: 24 + 34,
    });
  });

  // Follow-up 288: the email example under the field is gone from Login.
  it.each([false, true])("shows no email example on Login (team %s)", async (teamAccess) => {
    const screen = await render(<LoginScreen onSubmit={jest.fn()} teamAccess={teamAccess} />);

    expect(screen.queryByText(/^Ej\.:/)).toBeNull();
  });

  it("shows neutral feedback for rejected credentials", async () => {
    const screen = await submitLogin(jest.fn().mockResolvedValue({ status: "rejected" }));

    expect(
      screen.getByRole("alert", {
        name: "El correo o la contraseña no son correctos.",
      }),
    ).toBeOnTheScreen();
    // C01e: on the white sheet the alert fills rosa 50.
    expect(screen.getByTestId("form-alert")).toHaveStyle({ backgroundColor: "transparent" });
  });

  it("uses the server retry time and disables Login when throttled", async () => {
    const screen = await submitLogin(
      jest.fn().mockResolvedValue({
        retryAfterSeconds: 30,
        status: "throttled",
      }),
    );

    expect(
      screen.getByRole("alert", {
        name: "Demasiados intentos.",
      }),
    ).toBeOnTheScreen();
    expect(screen.getByText("Podrás intentarlo en 0:30.")).toBeOnTheScreen();
    // C01t: on the white sheet the wait keeps the 50 fill.
    expect(screen.getByTestId("wait-notice")).toHaveStyle({ backgroundColor: "#FAF7F2" });
    expect(screen.getByRole("button", { name: "Iniciar sesión" })).toBeDisabled();
  });

  // ADR-0120: the same box and countdown, but nobody tried too many times.
  it("asks for a few seconds when the server's password line is full", async () => {
    const onSubmit = jest
      .fn()
      .mockResolvedValueOnce({ busy: true, retryAfterSeconds: 5, status: "throttled" });
    const screen = await submitLogin(onSubmit);

    expect(screen.getByRole("alert", { name: "Danos unos segundos." })).toBeOnTheScreen();
    expect(screen.getByText("Podrás intentarlo en 0:05.")).toBeOnTheScreen();
    expect(screen.queryByText("Demasiados intentos.")).toBeNull();
    expect(screen.getByTestId("wait-notice")).toHaveStyle({ backgroundColor: "#FAF7F2" });
    expect(screen.getByRole("button", { name: "Iniciar sesión" })).toBeDisabled();
  });

  it("goes back to «Demasiados intentos.» when the next wait is for her attempts", async () => {
    jest.useFakeTimers();
    try {
      const onSubmit = jest
        .fn()
        .mockResolvedValueOnce({ busy: true, retryAfterSeconds: 1, status: "throttled" })
        .mockResolvedValueOnce({ retryAfterSeconds: 30, status: "throttled" });
      const screen = await submitLogin(onSubmit);
      expect(screen.getByText("Danos unos segundos.")).toBeOnTheScreen();
      await act(async () => {
        jest.advanceTimersByTime(1_000);
      });
      expect(screen.queryByTestId("wait-notice")).toBeNull();

      await fireEvent.press(screen.getByRole("button", { name: "Iniciar sesión" }));

      expect(screen.getByText("Demasiados intentos.")).toBeOnTheScreen();
      expect(screen.queryByText("Danos unos segundos.")).toBeNull();
    } finally {
      jest.useRealTimers();
    }
  });

  // MOB-060: the button shows it is working while the request is in flight.
  it("shows Iniciar sesión busy while the login is in flight", async () => {
    let answer: (value: { status: "rejected" }) => void = () => undefined;
    const onSubmit = jest.fn(
      () =>
        new Promise<{ status: "rejected" }>((resolve) => {
          answer = resolve;
        }),
    );
    const screen = await render(<LoginScreen onSubmit={onSubmit} />);
    await fireEvent.changeText(screen.getByLabelText("Correo electrónico"), "ana@example.com");
    await fireEvent.changeText(screen.getByLabelText("Contraseña"), "local password");

    const pressed = fireEvent.press(screen.getByRole("button", { name: "Iniciar sesión" }));
    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Iniciar sesión" })).toBeBusy();
    });

    answer({ status: "rejected" });
    await pressed;
    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Iniciar sesión" })).not.toBeBusy();
    });
  });

  it("formats a long server wait as minutes and seconds", async () => {
    const screen = await submitLogin(
      jest.fn().mockResolvedValue({
        retryAfterSeconds: 252,
        status: "throttled",
      }),
    );

    expect(screen.getByText("Podrás intentarlo en 4:12.")).toBeOnTheScreen();
  });

  it("offers recovery and registration with the designed wording", async () => {
    const onForgotPassword = jest.fn();
    const onRegister = jest.fn();
    const screen = await render(
      <LoginScreen onForgotPassword={onForgotPassword} onRegister={onRegister} />,
    );

    await fireEvent.press(screen.getByRole("button", { name: "¿Olvidaste tu contraseña?" }));
    expect(screen.getByText("¿No tienes una cuenta?")).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("button", { name: "Regístrate" }));

    expect(onForgotPassword).toHaveBeenCalled();
    expect(onRegister).toHaveBeenCalled();
  });

  it("shows the notice left by a closed Account", async () => {
    const screen = await render(
      <LoginScreen notice="Cerramos tu cuenta. Gracias por entrenar con nosotras." />,
    );

    const words = screen.getByText("Cerramos tu cuenta. Gracias por entrenar con nosotras.");
    expect(words).toHaveStyle({ color: "#4A4A4A", fontSize: 16 });
    // C01n, C01c2: the soft aviso, a 200 rule and an 18 pt ink check.
    expect(screen.getByTestId("login-notice")).toHaveStyle({
      backgroundColor: "#FAF7F2",
      borderColor: "#DABDB8",
      borderRadius: 14,
      borderWidth: 1,
      gap: 10,
      paddingHorizontal: 14,
      paddingVertical: 12,
    });
    const check = screen.getByTestId("glyph-check", { includeHiddenElements: true });
    expect(check).toHaveProp("width", 18);
    expect(check).toHaveProp("stroke", "#4A4A4A");
  });

  // Owner, 2026-12-31 (V03-35): the keyboard adds a space after the address.
  it("takes the address with spaces around it, and never trims the password", async () => {
    const onSubmit = jest.fn().mockResolvedValue(undefined);
    const screen = await render(<LoginScreen onSubmit={onSubmit} />);

    await fireEvent.changeText(screen.getByLabelText("Correo electrónico"), " ana@example.com ");
    await fireEvent.changeText(screen.getByLabelText("Contraseña"), " local password ");
    await fireEvent.press(screen.getByRole("button", { name: "Iniciar sesión" }));

    await waitFor(() =>
      expect(onSubmit).toHaveBeenCalledWith({
        email: "ana@example.com",
        password: " local password ",
      }),
    );
  });
});
