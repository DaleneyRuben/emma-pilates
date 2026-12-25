import { render, waitFor } from "@testing-library/react-native";
import { Dimensions } from "react-native";

import { EmailChangeLinkScreen } from "../account/email-change-link-screen";
import { WideScreens } from "../ui/tablet-layout";
import { AuthenticationScreen } from "./auth-layout";
import type { AuthenticationApi } from "./authentication-api";
import { AuthenticationFlow } from "./authentication-flow";

const rama = "ground-decoration-rama";

function createApi(inspection: Awaited<ReturnType<AuthenticationApi["inspectLink"]>>) {
  return {
    activateAccount: jest.fn(),
    inspectLink: jest.fn().mockResolvedValue(inspection),
    readRegistrationStatus: jest.fn().mockResolvedValue("pending"),
  } as unknown as AuthenticationApi;
}

function openLink(api: AuthenticationApi, type: "activate-account" | "recover-password") {
  return render(
    <AuthenticationFlow allowClientRegistration api={api} intent={{ token: "link-token", type }} />,
  );
}

function windowWidth(width: number) {
  jest.spyOn(Dimensions, "get").mockReturnValue({ fontScale: 1, height: 1194, scale: 2, width });
}

afterEach(() => jest.restoreAllMocks());

// Follow-up 318 (rule A): a client link page with no way back and no form is
// an access page, so it draws the branch whatever its title's length or logo,
// as its staff twins (E-A06a, E-A07–E-A10d) do. The forms (C21, 21T) do not.
describe("the branch on a client link page", () => {
  it.each([
    ["C21c, an expired activation", "activate-account", "expired", "Este enlace ya no es válido"],
    [
      "C21d, a removed invitation",
      "activate-account",
      "removed",
      "Esta invitación ya no está activa",
    ],
    ["C21e, an expired reset", "recover-password", "expired", "Este enlace ya no es válido"],
  ] as const)("draws it on %s", async (_board, type, status, title) => {
    const purpose = type === "activate-account" ? "activation" : "password_recovery";
    const screen = await openLink(createApi({ purpose, status }), type);

    const words = await screen.findByText(title);
    expect(screen.getByTestId(rama)).toBeOnTheScreen();
    // iPhone test of 1.7.0: neither the title nor the line crosses the branch.
    expect(words.parent).toHaveStyle({ paddingRight: 84 });
    expect(screen.getByTestId("authentication-panel")).toHaveStyle({ paddingRight: 84 });
  });

  it("draws it on C21a while the link is checked", async () => {
    const api = {
      inspectLink: jest.fn(() => new Promise(() => undefined)),
      readRegistrationStatus: jest.fn().mockResolvedValue("pending"),
    } as unknown as AuthenticationApi;
    const screen = await openLink(api, "activate-account");

    expect(await screen.findByText("Comprobando enlace")).toBeOnTheScreen();
    expect(screen.getByTestId(rama)).toBeOnTheScreen();
  });

  it("leaves it out of the C21 form", async () => {
    const screen = await openLink(
      createApi({ purpose: "activation", status: "current" }),
      "activate-account",
    );

    expect(await screen.findByText("Crea tu contraseña")).toBeOnTheScreen();
    expect(screen.queryByTestId(rama)).toBeNull();
  });

  it.each([
    ["changed", "Tu correo cambió"],
    ["expired", "Enlace vencido"],
    ["invalid", "Enlace no válido"],
    ["email_unavailable", "Correo no disponible"],
  ] as const)("draws it on the email change's %s outcome (C26–C26e)", async (status, title) => {
    let finish: (result: { status: typeof status }) => void = () => undefined;
    const completeEmailChange = jest.fn(
      () =>
        new Promise<{ status: typeof status }>((resolve) => {
          finish = resolve;
        }),
    );
    const screen = await render(
      <EmailChangeLinkScreen api={{ completeEmailChange }} onDone={jest.fn()} token="secret" />,
    );

    // C26b: the page while the change is confirmed.
    expect(screen.getByText("Confirmando tu correo")).toBeOnTheScreen();
    expect(screen.getByTestId(rama)).toBeOnTheScreen();
    finish({ status });
    await waitFor(() => expect(screen.getByText(title)).toBeOnTheScreen());
    expect(screen.getByTestId(rama)).toBeOnTheScreen();
  });

  it.each([
    ["21Tb, the activated account", { title: "Tu cuenta está activa" }],
    ["26T, the changed email", { title: "Tu correo cambió" }],
    ["a long unbranded title", { brand: false, title: "Esta invitación ya no está activa" }],
  ])("draws it on the tablet's %s", async (_board, props) => {
    windowWidth(834);
    const screen = await render(
      <WideScreens>
        <AuthenticationScreen {...props} />
      </WideScreens>,
    );

    expect(screen.getByTestId("tablet-auth-hero")).toBeOnTheScreen();
    expect(screen.getByTestId(rama)).toBeOnTheScreen();
  });

  it("leaves it out of the 21T form on the tablet", async () => {
    windowWidth(834);
    const screen = await render(
      <WideScreens>
        <AuthenticationScreen form title="Crea tu contraseña" />
      </WideScreens>,
    );

    expect(screen.queryByTestId(rama)).toBeNull();
  });
});
