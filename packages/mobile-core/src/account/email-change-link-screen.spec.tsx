import { render, waitFor, fireEvent } from "@testing-library/react-native";

import { EmailChangeLinkScreen, homeButtonLabel } from "./email-change-link-screen";

describe("EmailChangeLinkScreen", () => {
  it.each([
    ["changed", "Tu correo cambió", "Desde ahora inicia sesión con tu correo nuevo."],
    ["expired", "Enlace vencido", "Pide el cambio de nuevo desde Editar perfil."],
    ["email_unavailable", "Correo no disponible", "Ya está en uso. Usa otro desde Editar perfil."],
  ] as const)("completes the link and shows the %s outcome", async (status, title, body) => {
    let finish: (result: { status: typeof status }) => void = () => undefined;
    const completeEmailChange = jest.fn(
      () =>
        new Promise<{ status: typeof status }>((resolve) => {
          finish = resolve;
        }),
    );
    const onDone = jest.fn();
    const screen = await render(
      <EmailChangeLinkScreen api={{ completeEmailChange }} onDone={onDone} token="change-secret" />,
    );

    expect(screen.getByText("Confirmando tu correo")).toBeOnTheScreen();
    finish({ status });
    await waitFor(() => {
      expect(screen.getByText(title)).toBeOnTheScreen();
    });
    expect(screen.getByText(body)).toBeOnTheScreen();
    expect(completeEmailChange).toHaveBeenCalledWith("change-secret");
    expect(onDone).not.toHaveBeenCalledWith(expect.anything());

    await fireEvent.press(screen.getByRole("button", { name: "Continuar" }));

    expect(onDone).toHaveBeenCalledWith(status === "changed");
  });

  // C26e: the address is taken, so the result disc's mail glyph is Destructivo.
  it("draws the unavailable email's glyph in Destructivo", async () => {
    const screen = await render(
      <EmailChangeLinkScreen
        api={{ completeEmailChange: jest.fn().mockResolvedValue({ status: "email_unavailable" }) }}
        onDone={jest.fn()}
        token="change-secret"
      />,
    );

    expect(await screen.findByText("Correo no disponible")).toBeOnTheScreen();
    expect(screen.getByTestId("outcome-icon-mail", { includeHiddenElements: true })).toHaveProp(
      "stroke",
      "#A04640",
    );
  });

  // FIX-039 (DES-012): a Staff Member's change was asked by the studio, so
  // she is sent back to the studio, never to Editar perfil.
  it.each([
    ["changed", "Correo confirmado", "Desde ahora entras con tu correo nuevo."],
    [
      "expired",
      "El enlace ya no sirve",
      "Pide otro en el estudio. Sigues entrando con tu correo anterior.",
    ],
    [
      "email_unavailable",
      "No pudimos cambiar el correo",
      "Ese correo ya lo usa otra cuenta. Habla con el estudio.",
    ],
  ] as const)("words the staff %s outcome for the studio", async (status, title, body) => {
    const screen = await render(
      <EmailChangeLinkScreen
        api={{ completeEmailChange: jest.fn().mockResolvedValue({ status }) }}
        audience="staff"
        onDone={jest.fn()}
        token="change-secret"
      />,
    );

    expect(await screen.findByText(title)).toBeOnTheScreen();
    expect(screen.getByText(body)).toBeOnTheScreen();
  });

  // C26d, E-A10c: the title says it; no line repeats it.
  it.each(["client", "staff"] as const)(
    "draws no body for an invalid link (%s)",
    async (audience) => {
      const screen = await render(
        <EmailChangeLinkScreen
          api={{ completeEmailChange: jest.fn().mockResolvedValue({ status: "invalid" }) }}
          audience={audience}
          onDone={jest.fn()}
          token="change-secret"
        />,
      );

      expect(await screen.findByText("Enlace no válido")).toBeOnTheScreen();
      expect(screen.queryByText("Este enlace no es válido.")).toBeNull();
    },
  );

  // OQ-9 (a): the button names where it goes, the person's own home.
  it("labels the button with the caller's destination", async () => {
    const onDone = jest.fn();
    const screen = await render(
      <EmailChangeLinkScreen
        api={{ completeEmailChange: jest.fn().mockResolvedValue({ status: "changed" }) }}
        audience="staff"
        doneLabel="Ir a mi agenda"
        onDone={onDone}
        token="change-secret"
      />,
    );

    await fireEvent.press(await screen.findByRole("button", { name: "Ir a mi agenda" }));
    expect(onDone).toHaveBeenCalledWith(true);
  });

  it.each([
    ["trainer", "Ir a mi agenda"],
    ["nutritionist", "Ir a mi agenda"],
    ["assistant", "Ir a Hoy"],
    ["administrator", "Ir a Inicio"],
    ["coordinator", "Ir a Inicio"],
    ["client", "Ir al inicio"],
    [undefined, "Continuar"],
  ] as const)("names the %s home «%s»", (role, label) => {
    expect(homeButtonLabel(role)).toBe(label);
  });
});
