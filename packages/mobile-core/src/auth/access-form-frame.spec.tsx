import { fireEvent, render, waitFor, within } from "@testing-library/react-native";
import { Dimensions, StyleSheet } from "react-native";

import { AuthenticationApiError, type AuthenticationApi } from "./authentication-api";
import { AuthenticationFlow } from "./authentication-flow";

const brand = { name: "Emma Pilates Studio" };
const rama = "ground-decoration-rama";

function windowSize(width: number, height = 844) {
  jest.spyOn(Dimensions, "get").mockReturnValue({ fontScale: 1, height, scale: 2, width });
}

const flat = (node: { props: { style?: unknown } }) =>
  StyleSheet.flatten(node.props.style as never) as Record<string, unknown>;

beforeEach(() => windowSize(390));
afterEach(() => jest.restoreAllMocks());

// Follow-up 385: the access forms are one design in both apps.
describe.each([
  ["Client", true],
  ["Staff", false],
])("the password form's frame (%s)", (_app, client) => {
  const open = (inspectLink: AuthenticationApi["inspectLink"]) =>
    render(
      <AuthenticationFlow
        allowClientRegistration={client}
        api={{ inspectLink } as unknown as AuthenticationApi}
        intent={{ token: "t", type: "activate-account" }}
      />,
    );
  const current = jest.fn().mockResolvedValue({ purpose: "activation", status: "current" });

  it("stands on the ground under the small logo, with no branch (C21, E-A06)", async () => {
    const screen = await open(current);
    await screen.findByText("Crea tu contraseña");

    expect(flat(screen.getByRole("image", brand))).toMatchObject({
      alignSelf: "flex-start",
      marginBottom: 2,
      marginLeft: -6,
      marginTop: -6,
      width: 132,
    });
    expect(screen.queryByTestId(rama)).toBeNull();
    expect(flat(screen.getByTestId("authentication-panel")).backgroundColor).toBeUndefined();
    expect(screen.getByRole("header", { name: "Crea tu contraseña" })).toHaveStyle({
      fontFamily: "Oranienbaum_400Regular",
      fontSize: 34,
    });
    expect(
      within(screen.getByTestId("auth-actions")).getByRole("button", { name: "Activar cuenta" }),
    ).toBeOnTheScreen();
  });

  it("is the 560 pt sheet under the 300 pt logo on a tablet (21T, E-A06T)", async () => {
    windowSize(834, 1194);
    const screen = await open(current);
    await screen.findByText("Crea tu contraseña");

    expect(screen.getByRole("image", brand)).toHaveStyle({ width: 300 });
    expect(screen.queryByTestId(rama)).toBeNull();
    const sheet = screen.getByTestId("authentication-panel");
    expect(sheet).toHaveStyle({ backgroundColor: "#FFFDFA", maxWidth: 560 });
    expect(within(sheet).getByRole("header", { name: "Crea tu contraseña" })).toHaveStyle({
      fontSize: 34,
    });
  });

  it("keeps the frame, with the branch, while the link is checked (C21a, E-A06a)", async () => {
    const screen = await open(() => new Promise(() => undefined));

    const title = screen.getByRole("header", { name: "Comprobando enlace" });
    expect(screen.getByRole("image", brand)).toHaveStyle({ width: 132 });
    expect(screen.getByTestId(rama)).toBeOnTheScreen();
    // iPhone test of 1.7.0: the title ends before the branch.
    expect(title.parent).toHaveStyle({ paddingRight: 43 });
  });
});

describe("the team's capsule on Recuperar contraseña", () => {
  async function open(client: boolean, api: Partial<AuthenticationApi> = {}) {
    const screen = await render(
      <AuthenticationFlow allowClientRegistration={client} api={api as AuthenticationApi} />,
    );
    await fireEvent.press(screen.getByRole("button", { name: "¿Olvidaste tu contraseña?" }));
    return screen;
  }

  it("stands over the field on a phone (E-A04)", async () => {
    const screen = await open(false);

    expect(screen.getByTestId("authentication-panel")).toContainElement(
      screen.getByText("Acceso del equipo"),
    );
  });

  it("stands under the logo on a tablet, as on the team's sign-in (E-A04T)", async () => {
    windowSize(834, 1194);
    const screen = await open(false);

    const hero = screen.getByTestId("tablet-auth-hero");
    expect(hero).toContainElement(screen.getByRole("image", brand));
    expect(hero).toContainElement(screen.getByText("Acceso del equipo"));
    expect(hero).toHaveStyle({ gap: 22 });
    expect(screen.getByTestId("authentication-panel")).toContainElement(
      screen.getByLabelText("Correo electrónico"),
    );
  });

  it.each([390, 834])("is not drawn for a client at %s points", async (width) => {
    windowSize(width);
    const screen = await open(true);

    expect(screen.queryByText("Acceso del equipo")).toBeNull();
  });

  it.each([true, false])(
    "fills a failure in Marfil on a tablet's sheet (client %s)",
    async (client) => {
      windowSize(834, 1194);
      const screen = await open(client, {
        requestPasswordRecovery: jest.fn().mockRejectedValue(new Error("offline")),
      });
      await fireEvent.changeText(screen.getByLabelText("Correo electrónico"), "ana@emma.bo");
      await fireEvent.press(screen.getByRole("button", { name: "Enviar enlace" }));

      expect(await screen.findByTestId("form-alert")).toHaveStyle({
        backgroundColor: "transparent",
      });
    },
  );

  it("draws the wait notice white with a rosa 200 rule (E-A04b)", async () => {
    const screen = await open(false, {
      requestPasswordRecovery: jest
        .fn()
        .mockRejectedValue(new AuthenticationApiError("limited", 429, "rate_limit_exceeded", 45)),
    });
    await fireEvent.changeText(screen.getByLabelText("Correo electrónico"), "ana@emma.bo");
    await fireEvent.press(screen.getByRole("button", { name: "Enviar enlace" }));

    await waitFor(() =>
      expect(screen.getByTestId("wait-notice")).toHaveStyle({
        backgroundColor: "#FFFDFA",
        borderColor: "#DABDB8",
        borderWidth: 1,
      }),
    );
  });
});
