import { within, fireEvent, render, waitFor } from "@testing-library/react-native";

import { EmailChangeLinkScreen } from "../account/email-change-link-screen";
import { colors } from "../ui/tokens";
import type { AuthenticationApi } from "./authentication-api";
import { AuthenticationFlow } from "./authentication-flow";

type Screen = Awaited<ReturnType<typeof render>>;
type Inspection = Awaited<ReturnType<AuthenticationApi["inspectLink"]>>;

const api = (inspection?: Inspection) =>
  ({
    activateAccount: jest.fn().mockResolvedValue({ status: "activated" }),
    inspectLink: jest.fn().mockResolvedValue(inspection),
    requestPasswordRecovery: jest.fn().mockResolvedValue({ status: "accepted" }),
  }) as unknown as AuthenticationApi;

const hidden = { includeHiddenElements: true };

// Audit (C01c, C21b, C26e, kit `resultado`): on the client phone the title
// stands alone on the band, left, and the white card starts with the 56 pt
// rosa 100 disc and its 28 pt glyph.
const expectResult = (
  screen: Screen,
  icon: string,
  title: string,
  stroke: string = colors.text,
) => {
  const panel = screen.getByTestId("authentication-panel");
  const disc = within(panel).getByTestId("outcome-badge", hidden);
  expect(disc).toHaveStyle({ backgroundColor: "#EFE1DD", borderRadius: 28, height: 56 });
  expect(panel).toHaveStyle({
    alignItems: "flex-start",
    gap: 10,
    paddingBottom: 20,
    paddingTop: 18,
  });
  const drawn = screen.getByTestId(`outcome-icon-${icon}`, hidden);
  expect(drawn).toHaveProp("stroke", stroke);
  expect(drawn).toHaveProp("width", 28);
  expect(screen.getByTestId("screen-header")).toContainElement(screen.getByText(title));
  expect(screen.getByText(title)).not.toHaveStyle({ textAlign: "center" });
};

describe("The outcome badge (MOB-035)", () => {
  it.each([false, true])(
    "draws the success check on «Revisa tu correo» (staff: %s)",
    async (staff) => {
      const screen = await render(
        <AuthenticationFlow allowClientRegistration={!staff} api={api()} />,
      );
      await fireEvent.press(screen.getByRole("button", { name: "¿Olvidaste tu contraseña?" }));
      await fireEvent.changeText(screen.getByLabelText("Correo electrónico"), "ana@example.com");
      await fireEvent.press(screen.getByRole("button", { name: "Enviar enlace" }));

      await screen.findByText("Revisa tu correo");
      if (staff) {
        // Audit SA-02 (E-A05): the 56 pt rosa 100 disc, centred, over a 24 pt title.
        expect(screen.getByTestId("outcome-badge", hidden)).toHaveStyle({
          backgroundColor: "#EFE1DD",
          height: 56,
        });
        expect(screen.getByTestId("outcome-icon-check", hidden)).toHaveProp("width", 28);
        expect(screen.getByText("Revisa tu correo")).toHaveStyle({
          fontSize: 26,
          textAlign: "center",
        });
        return;
      }
      // Audit (C20b, kit `resultado`): a client's outcome under its titled bar
      // is a left-aligned card, a 56 pt rosa 100 disc and a titulo-bloque title.
      expect(screen.getByTestId("outcome-badge", hidden)).toHaveStyle({
        backgroundColor: "#EFE1DD",
        height: 56,
        width: 56,
      });
      expect(
        within(screen.getByTestId("authentication-panel")).getByText("Revisa tu correo"),
      ).not.toHaveStyle({
        textAlign: "center",
      });
    },
  );

  it("draws the success check once the account is active (21, S19)", async () => {
    const screen = await render(
      <AuthenticationFlow
        api={api({ purpose: "activation", status: "current" })}
        intent={{ token: "link-token", type: "activate-account" }}
      />,
    );
    await fireEvent.changeText(await screen.findByLabelText("Contraseña nueva"), "pilates2026");
    await fireEvent.changeText(screen.getByLabelText("Confirmar contraseña"), "pilates2026");
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Activar cuenta" })).not.toBeDisabled(),
    );
    await fireEvent.press(screen.getByRole("button", { name: "Activar cuenta" }));

    await screen.findByText("Tu cuenta está activa");
    expectResult(screen, "check", "Tu cuenta está activa");
  });

  it.each([
    ["activate-account", "activation", "expired", "Este enlace ya no es válido"],
    ["activate-account", "activation", "removed", "Esta invitación ya no está activa"],
    // C21e's dead reset link draws no disc (password-link-screen.spec).
  ] as const)(
    "draws the Palo de rosa clock on a dead %s link (%s, %s)",
    async (type, purpose, status, title) => {
      const screen = await render(
        <AuthenticationFlow
          api={api({ purpose, status } as Inspection)}
          intent={{ token: "link-token", type }}
        />,
      );

      await screen.findByText(title);
      expectResult(screen, "clock", title);
    },
  );

  it.each([
    [null, "mail", "Confirmando tu correo"],
    ["changed", "check", "Tu correo cambió"],
    ["expired", "clock", "Enlace vencido"],
    // Audit (C26d, C26e): the alert circle and the envelope.
    ["email_unavailable", "mail", "Correo no disponible"],
  ] as const)("draws 22's %s outcome with its icon", async (status, icon, title) => {
    const completeEmailChange =
      status === null
        ? () => new Promise<never>(() => undefined)
        : jest.fn().mockResolvedValue({ status });
    const screen = await render(
      <EmailChangeLinkScreen api={{ completeEmailChange }} onDone={jest.fn()} token="t" />,
    );

    await screen.findByText(title);
    // C26e: the taken address draws its glyph in Destructivo.
    expectResult(
      screen,
      icon,
      title,
      status === "email_unavailable" ? colors.destructivo : colors.text,
    );
    // C26: only the change draws the logo; C26b–e draw no brand.
    expect(screen.queryAllByRole("image", { name: "Emma Pilates Studio" })).toHaveLength(
      status === "changed" ? 1 : 0,
    );
  });

  // C26d (audit 1-67): the title and the button, no disc.
  it("draws 22's invalid outcome as its title alone", async () => {
    const completeEmailChange = jest.fn().mockResolvedValue({ status: "invalid" });
    const screen = await render(
      <EmailChangeLinkScreen api={{ completeEmailChange }} onDone={jest.fn()} token="t" />,
    );

    await screen.findByText("Enlace no válido");
    expect(screen.queryByTestId("outcome-badge", hidden)).toBeNull();
  });
});
