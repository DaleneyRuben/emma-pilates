import { render, waitFor } from "@testing-library/react-native";
import { StyleSheet } from "react-native";

import { EmailChangeLinkScreen } from "../account/email-change-link-screen";
import type { AuthenticationApi } from "./authentication-api";
import { AuthenticationFlow } from "./authentication-flow";

function linkApi(): AuthenticationApi {
  return {
    inspectLink: jest.fn().mockResolvedValue({ purpose: "activation", status: "current" }),
  } as unknown as AuthenticationApi;
}

// Redesign C21, C21b, C26: the client's link pages open with the logo image,
// 132 pt wide at the start; C26b–e (confirming and the failures) draw none.
describe("the client link pages' brand", () => {
  it("draws the logo image small and at the start on Crea tu contraseña", async () => {
    const api = linkApi();
    const screen = await render(
      <AuthenticationFlow
        allowClientRegistration
        api={api}
        intent={{ token: "t", type: "activate-account" }}
      />,
    );
    await screen.findByText("Crea tu contraseña");

    const logo = screen.getByRole("image", { name: "Emma Pilates Studio" });
    expect(StyleSheet.flatten(logo.props.style)).toMatchObject({
      alignSelf: "flex-start",
      marginBottom: 2,
      marginLeft: -6,
      marginTop: -6,
      width: 132,
    });
    expect(screen.queryByText("Emma Pilates Studio")).toBeNull();
  });

  it("draws the logo on C26's changed outcome", async () => {
    const completeEmailChange = jest.fn().mockResolvedValue({ status: "changed" });
    const screen = await render(
      <EmailChangeLinkScreen api={{ completeEmailChange }} onDone={jest.fn()} token="t" />,
    );
    await screen.findByText("Tu correo cambió");

    expect(screen.getByRole("image", { name: "Emma Pilates Studio" })).toBeOnTheScreen();
  });

  it.each(["expired", "invalid", "email_unavailable"] as const)(
    "draws no brand on C26's %s outcome",
    async (status) => {
      const completeEmailChange = jest.fn().mockResolvedValue({ status });
      const screen = await render(
        <EmailChangeLinkScreen api={{ completeEmailChange }} onDone={jest.fn()} token="t" />,
      );
      await waitFor(() => expect(screen.getByText("Continuar")).toBeOnTheScreen());

      expect(screen.queryByRole("image", { name: "Emma Pilates Studio" })).toBeNull();
      expect(screen.queryByText("Emma Pilates Studio")).toBeNull();
    },
  );

  it("draws no brand while C26b confirms", async () => {
    const completeEmailChange = () => new Promise<never>(() => undefined);
    const screen = await render(
      <EmailChangeLinkScreen api={{ completeEmailChange }} onDone={jest.fn()} token="t" />,
    );
    await screen.findByText("Confirmando tu correo");

    expect(screen.queryByRole("image", { name: "Emma Pilates Studio" })).toBeNull();
    expect(screen.queryByText("Emma Pilates Studio")).toBeNull();
  });
});
