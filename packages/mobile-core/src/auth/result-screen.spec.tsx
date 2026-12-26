import { fireEvent, render, waitFor, within } from "@testing-library/react-native";
import { Dimensions, StyleSheet } from "react-native";

import { EmailChangeLinkScreen } from "../account/email-change-link-screen";
import { colors } from "../ui/tokens";
import type { AuthenticationApi } from "./authentication-api";
import { AuthenticationFlow } from "./authentication-flow";
import { RegistrationLapsed } from "./pending-registration-screens";
import { ResultScreen } from "./result-screen";
import { VerifyEmailScreen } from "./verify-email-screen";

type Screen = Awaited<ReturnType<typeof render>>;

const hidden = { includeHiddenElements: true };
const brand = { name: "Emma Pilates Studio" };

function windowSize(width: number, height = 844) {
  jest.spyOn(Dimensions, "get").mockReturnValue({ fontScale: 1, height, scale: 2, width });
}

const never = () => new Promise<never>(() => undefined);

const flat = (node: { props: { style?: unknown } }) =>
  StyleSheet.flatten(node.props.style as never) as Record<string, unknown>;

/** A phone's result: the centred logo and the branch, then disc, title and words. */
function expectResult(screen: Screen, icon: string, title: string, stroke: string = colors.text) {
  expect(flat(screen.getByRole("image", brand))).toMatchObject({ alignSelf: "center", width: 180 });
  expect(screen.getByTestId("ground-decoration-rama")).toBeOnTheScreen();
  const result = within(screen.getByTestId("auth-result"));
  expect(screen.getByTestId("auth-result")).toHaveStyle({ alignItems: "center" });
  expect(flat(screen.getByTestId("auth-result")).backgroundColor).toBeUndefined();
  expect(result.getByTestId("outcome-badge", hidden)).toHaveStyle({
    alignSelf: "center",
    backgroundColor: "#EFE1DD",
    height: 56,
    width: 56,
  });
  expect(result.getByTestId(`outcome-icon-${icon}`, hidden)).toHaveProp("stroke", stroke);
  expect(result.getByRole("header", { name: title })).toHaveStyle({
    fontFamily: "Oranienbaum_400Regular",
    fontSize: 34,
    textAlign: "center",
  });
}

beforeEach(() => windowSize(390));
afterEach(() => jest.restoreAllMocks());

describe.each([
  ["Client", true],
  ["Staff", false],
])("the results of a password link (%s)", (_app, client) => {
  const open = (api: Partial<AuthenticationApi>, type: "activate-account" | "recover-password") =>
    render(
      <AuthenticationFlow
        allowClientRegistration={client}
        api={api as AuthenticationApi}
        intent={{ token: "link-token", type }}
      />,
    );

  it("draws the activated account (C21b, E-A07)", async () => {
    const screen = await open(
      {
        activateAccount: jest.fn().mockResolvedValue({ status: "activated" }),
        inspectLink: jest.fn().mockResolvedValue({ purpose: "activation", status: "current" }),
      },
      "activate-account",
    );
    await fireEvent.changeText(await screen.findByLabelText("Contraseña nueva"), "pilates2026");
    await fireEvent.changeText(screen.getByLabelText("Confirmar contraseña"), "pilates2026");
    await fireEvent.press(screen.getByRole("button", { name: "Activar cuenta" }));

    await screen.findByText("Tu cuenta está activa");
    expectResult(screen, "check", "Tu cuenta está activa");
    expect(screen.getByText("Tu correo quedó verificado.")).toHaveStyle({ textAlign: "center" });
    expect(
      within(screen.getByTestId("auth-actions")).getByRole("button", {
        name: "Ir a iniciar sesión",
      }),
    ).toBeOnTheScreen();
  });

  it.each([
    ["activate-account", "activation", "expired", "Este enlace ya no es válido"],
    ["activate-account", "activation", "removed", "Esta invitación ya no está activa"],
    ["recover-password", "password_recovery", "expired", "Este enlace ya no es válido"],
  ] as const)(
    "draws the clock on a dead %s link (%s, %s)",
    async (type, purpose, status, title) => {
      const screen = await open(
        { inspectLink: jest.fn().mockResolvedValue({ purpose, status }) },
        type,
      );

      await screen.findByText(title);
      expectResult(screen, "clock", title);
    },
  );
});

describe("the results of an email change link", () => {
  const open = (audience: "client" | "staff", completeEmailChange: () => Promise<never>) =>
    render(
      <EmailChangeLinkScreen
        api={{ completeEmailChange }}
        audience={audience}
        onDone={jest.fn()}
        token="t"
      />,
    );

  it.each([
    ["client", "changed", "check", "Tu correo cambió"],
    ["client", "expired", "clock", "Enlace vencido"],
    ["client", "invalid", "blocked", "Enlace no válido"],
    ["client", "email_unavailable", "mail", "Correo no disponible"],
    ["staff", "changed", "check", "Correo confirmado"],
    ["staff", "expired", "clock", "El enlace ya no sirve"],
    ["staff", "invalid", "blocked", "Enlace no válido"],
    ["staff", "email_unavailable", "at", "No pudimos cambiar el correo"],
  ] as const)("draws the %s's %s outcome (C26, E-A10)", async (audience, status, icon, title) => {
    const screen = await open(audience, jest.fn().mockResolvedValue({ status }));

    await screen.findByText(title);
    // C26e: the client's taken address draws its glyph in Destructivo.
    expectResult(screen, icon, title, icon === "mail" ? colors.destructivo : colors.text);
  });

  it.each(["client", "staff"] as const)(
    "keeps the frame, with no button, while the %s's change is confirmed (C26b, E-A10a)",
    async (audience) => {
      const screen = await open(audience, never);

      expectResult(screen, "mail", "Confirmando tu correo");
      expect(screen.queryByTestId("auth-actions")).toBeNull();
    },
  );
});

describe("the results of a registration link", () => {
  const open = (verifyClientEmail: jest.Mock | typeof never) =>
    render(
      <VerifyEmailScreen
        api={{ verifyClientEmail } as never}
        onBack={jest.fn()}
        onSettled={jest.fn()}
        onVerified={jest.fn()}
        token="verification-token"
      />,
    );

  it("keeps the frame, with no button, while it is checked (C01k0)", async () => {
    const screen = await open(never);

    expectResult(screen, "mail", "Verificando correo");
    expect(screen.queryByTestId("auth-actions")).toBeNull();
  });

  it("draws the verified email with one button (C01k)", async () => {
    const screen = await open(jest.fn().mockResolvedValue({ status: "verified" }));

    await screen.findByText("Correo verificado");
    expectResult(screen, "check", "Correo verificado");
    expect(screen.queryByRole("button", { name: "Reintentar" })).toBeNull();
  });

  it("offers both ways on when it fails (C01k2)", async () => {
    const screen = await open(jest.fn().mockRejectedValue(new Error("offline")));

    await screen.findByText("No pudimos verificar tu enlace");
    expectResult(screen, "mail", "No pudimos verificar tu enlace");
    const actions = within(screen.getByTestId("auth-actions"));
    expect(actions.getByRole("button", { name: "Reintentar" })).toBeOnTheScreen();
    expect(actions.getByRole("button", { name: "Ir a iniciar sesión" })).toBeOnTheScreen();
  });

  it("draws the lapsed registration alike (C01v)", async () => {
    const screen = await render(
      <RegistrationLapsed onBack={jest.fn()} onRegisterAgain={jest.fn()} />,
    );

    expectResult(screen, "clock", "El registro venció");
  });
});

describe.each([
  ["Client", true],
  ["Staff", false],
])("the recovery email sent (%s)", (_app, client) => {
  async function send() {
    const api = {
      requestPasswordRecovery: jest.fn().mockResolvedValue({ status: "accepted" }),
    } as unknown as AuthenticationApi;
    const screen = await render(<AuthenticationFlow allowClientRegistration={client} api={api} />);
    await fireEvent.press(screen.getByRole("button", { name: "¿Olvidaste tu contraseña?" }));
    await fireEvent.changeText(screen.getByLabelText("Correo electrónico"), "ana@example.com");
    await fireEvent.press(screen.getByRole("button", { name: "Enviar enlace" }));
    await screen.findByText("Revisa tu correo");
    return screen;
  }

  it("centres it under the page's title, with no logo or branch (C20b, E-A05)", async () => {
    const screen = await send();

    expect(screen.getByRole("header", { name: "Recuperar contraseña" })).not.toHaveStyle({
      textAlign: "center",
    });
    expect(screen.queryByRole("image", brand)).toBeNull();
    expect(screen.queryByTestId("ground-decoration-rama")).toBeNull();
    const result = within(screen.getByTestId("auth-result"));
    expect(result.getByTestId("outcome-icon-check", hidden)).toHaveProp("width", 28);
    expect(result.getByText("Revisa tu correo")).toHaveStyle({ fontSize: 20, textAlign: "center" });
    expect(result.getByText(/Vence en 30 minutos/)).toHaveStyle({ textAlign: "center" });
  });

  it("centres it in the sheet, under the page's title, on a tablet", async () => {
    windowSize(834, 1194);
    const screen = await send();

    const sheet = within(screen.getByTestId("authentication-panel"));
    expect(sheet.getByRole("header", { name: "Recuperar contraseña" })).toBeOnTheScreen();
    expect(sheet.getByTestId("outcome-badge", hidden)).toHaveStyle({ height: 72 });
    expect(sheet.getByText("Revisa tu correo")).toHaveStyle({ textAlign: "center" });
  });
});

describe("the result's frame", () => {
  it("puts disc, title, words and button centred in a tablet's sheet (21Tb, E-A10T)", async () => {
    windowSize(834, 1194);
    const onPress = jest.fn();
    const screen = await render(
      <ResultScreen
        disc={{ icon: "check", tone: "success" }}
        note="Tu correo quedó verificado."
        primary={{ label: "Ir a iniciar sesión", onPress }}
        title="Tu cuenta está activa"
      />,
    );

    expect(screen.getByRole("image", brand)).toHaveStyle({ width: 300 });
    expect(screen.getByTestId("ground-decoration-rama")).toBeOnTheScreen();
    const sheet = within(screen.getByTestId("authentication-panel"));
    expect(sheet.getByTestId("outcome-badge", hidden)).toHaveStyle({ height: 72, width: 72 });
    expect(sheet.getByText("Tu cuenta está activa")).toHaveStyle({
      fontSize: 34,
      textAlign: "center",
    });
    expect(sheet.getByText("Tu correo quedó verificado.")).toHaveStyle({ textAlign: "center" });
    await fireEvent.press(sheet.getByRole("button", { name: "Ir a iniciar sesión" }));
    await waitFor(() => expect(onPress).toHaveBeenCalledTimes(1));
  });

  it("ends the logo before the branch on a 320 point phone", async () => {
    windowSize(320, 568);
    const screen = await render(
      <ResultScreen disc={{ icon: "clock", tone: "primary" }} title="Enlace vencido" />,
    );

    expect(screen.getByRole("image", brand)).toHaveStyle({ width: 136 });
  });
});
