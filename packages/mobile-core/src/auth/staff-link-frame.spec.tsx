import { render, waitFor } from "@testing-library/react-native";
import { Dimensions, StyleSheet } from "react-native";

import { EmailChangeLinkScreen } from "../account/email-change-link-screen";
import type { AuthenticationApi } from "./authentication-api";
import { AuthenticationFlow } from "./authentication-flow";

function windowWidth(width: number) {
  jest.spyOn(Dimensions, "get").mockReturnValue({ fontScale: 1, height: 1194, scale: 2, width });
}

afterEach(() => jest.restoreAllMocks());

const flat = (node: { props: { style?: unknown } }) =>
  StyleSheet.flatten(node.props.style as never);

async function openStaffLink(inspection: { purpose: string; status: string }) {
  const api = {
    inspectLink: jest.fn().mockResolvedValue(inspection),
  } as unknown as AuthenticationApi;
  const screen = await render(
    <AuthenticationFlow
      allowClientRegistration={false}
      api={api}
      intent={{ token: "t", type: "activate-account" }}
    />,
  );
  await waitFor(() => expect(api.inspectLink).toHaveBeenCalled());
  return screen;
}

// E-A06–E-A10: a staff link page is the sign-in's frame, the logo and the
// branch on the ground and the page in a sheet anchored to the bottom edge.
describe("the staff link pages' frame", () => {
  it("draws Crea tu contraseña under the 250 pt logo, in the bottom sheet", async () => {
    windowWidth(390);
    const screen = await openStaffLink({ purpose: "activation", status: "current" });
    await screen.findByText("Crea tu contraseña");

    const logo = screen.getByRole("image", { name: "Emma Pilates Studio" });
    expect(flat(logo)).toMatchObject({ width: 250 });
    expect(screen.queryByText("Emma Pilates Studio")).toBeNull();
    expect(screen.getByTestId("ground-decoration-rama")).toBeOnTheScreen();
    const sheet = screen.getByTestId("staff-access-sheet");
    expect(flat(sheet)).toMatchObject({
      backgroundColor: "#FFFDFA",
      borderTopLeftRadius: 28,
      borderTopRightRadius: 28,
      gap: 14,
      paddingHorizontal: 20,
      paddingTop: 26,
    });
    expect(sheet).toContainElement(screen.getByText("Crea tu contraseña"));
    // SA-05 (E-A06): the form's title is Lora 24 under its eyebrow.
    expect(screen.getByText("Crea tu contraseña")).toHaveStyle({
      fontFamily: "CrimsonPro_600SemiBold",
      fontSize: 26,
    });
    expect(sheet).toContainElement(screen.getAllByText("Activar cuenta")[0]);
  });

  it("centres the outcome and its action in the sheet (E-A08)", async () => {
    windowWidth(390);
    const screen = await openStaffLink({ purpose: "activation", status: "removed" });
    await screen.findByText("Esta invitación ya no está activa");

    const sheet = screen.getByTestId("staff-access-sheet");
    expect(sheet).toContainElement(screen.getByText("Esta invitación ya no está activa"));
    expect(sheet).toContainElement(screen.getByText("Ir a iniciar sesión"));
    expect(screen.getByText("Esta invitación ya no está activa")).toHaveStyle({
      fontSize: 26,
      textAlign: "center",
    });
  });

  it("draws a 480 pt sheet under the 300 pt logo on a tablet (E-A06T)", async () => {
    windowWidth(834);
    const screen = await openStaffLink({ purpose: "activation", status: "current" });
    await screen.findByText("Crea tu contraseña");

    expect(flat(screen.getByRole("image", { name: "Emma Pilates Studio" }))).toMatchObject({
      width: 300,
    });
    expect(flat(screen.getByTestId("staff-access-sheet"))).toMatchObject({
      alignSelf: "center",
      paddingHorizontal: 28,
      paddingTop: 30,
      width: 480,
    });
  });

  it("draws the staff email change in the same frame (E-A10)", async () => {
    windowWidth(390);
    const completeEmailChange = jest.fn().mockResolvedValue({ status: "changed" });
    const screen = await render(
      <EmailChangeLinkScreen
        api={{ completeEmailChange }}
        audience="staff"
        onDone={jest.fn()}
        token="t"
      />,
    );
    await screen.findByText("Correo confirmado");

    expect(screen.getByTestId("staff-access-sheet")).toContainElement(
      screen.getByText("Correo confirmado"),
    );
    expect(flat(screen.getByRole("image", { name: "Emma Pilates Studio" }))).toMatchObject({
      width: 250,
    });
  });
});
