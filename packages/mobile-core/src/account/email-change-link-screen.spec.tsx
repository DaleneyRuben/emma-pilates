import { render, waitFor, fireEvent } from "@testing-library/react-native";

import { AuthenticationApiError } from "../auth/authentication-api";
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

  // 1-57 (Android): tapping the link again in the open app kept the old answer.
  it("asks again when the link is opened again after no answer", async () => {
    const completeEmailChange = jest
      .fn()
      .mockRejectedValueOnce(new TypeError("Network request failed"))
      .mockResolvedValueOnce({ status: "changed" });
    const link = (opened: object) => (
      <EmailChangeLinkScreen api={api} onDone={jest.fn()} opened={opened} token="change-secret" />
    );
    const api = { completeEmailChange };
    const screen = await render(link({}));
    expect(await screen.findByText("No pudimos verificar tu enlace")).toBeOnTheScreen();

    await screen.rerender(link({}));
    expect(await screen.findByText("Tu correo cambió")).toBeOnTheScreen();

    await screen.rerender(link({}));
    expect(screen.getByText("Tu correo cambió")).toBeOnTheScreen();
    expect(completeEmailChange).toHaveBeenCalledTimes(2);
  });

  // 1-57: a good link was announced as «Enlace no válido» without a connection.
  it.each(["client", "staff"] as const)(
    "offers «Reintentar» when a %s's link gets no answer, and says it changed on the second try",
    async (audience) => {
      const completeEmailChange = jest
        .fn()
        .mockRejectedValueOnce(new TypeError("Network request failed"))
        .mockResolvedValueOnce({ status: "changed" });
      const onDone = jest.fn();
      const screen = await render(
        <EmailChangeLinkScreen
          api={{ completeEmailChange }}
          audience={audience}
          onDone={onDone}
          token={`lost-${audience}`}
        />,
      );

      expect(await screen.findByText("No pudimos verificar tu enlace")).toBeOnTheScreen();
      expect(screen.getByText("Revisa tu conexión.")).toBeOnTheScreen();
      expect(screen.queryByText("Enlace no válido")).toBeNull();

      await fireEvent.press(screen.getByRole("button", { name: "Reintentar" }));

      expect(
        await screen.findByText(audience === "staff" ? "Correo confirmado" : "Tu correo cambió"),
      ).toBeOnTheScreen();
      expect(completeEmailChange).toHaveBeenCalledTimes(2);
      await fireEvent.press(screen.getByRole("button", { name: "Continuar" }));
      expect(onDone).toHaveBeenCalledWith(true);
    },
  );

  // The server answers «changed» again to the link that did it, so «expired» is true.
  it("says an expired link expired, also after a try without a connection", async () => {
    const completeEmailChange = jest
      .fn()
      .mockRejectedValueOnce(new TypeError("Network request failed"))
      .mockResolvedValueOnce({ status: "expired" });
    const screen = await render(
      <EmailChangeLinkScreen api={{ completeEmailChange }} onDone={jest.fn()} token="late" />,
    );

    await fireEvent.press(await screen.findByRole("button", { name: "Reintentar" }));

    expect(await screen.findByText("Enlace vencido")).toBeOnTheScreen();
  });

  it("still calls a malformed link not valid", async () => {
    const refused = new AuthenticationApiError("refused", 400, "validation_failed", 0);
    const screen = await render(
      <EmailChangeLinkScreen
        api={{ completeEmailChange: jest.fn().mockRejectedValue(refused) }}
        onDone={jest.fn()}
        token="malformed"
      />,
    );
    expect(await screen.findByText("Enlace no válido")).toBeOnTheScreen();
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
