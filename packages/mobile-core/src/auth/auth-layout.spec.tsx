import { render } from "@testing-library/react-native";
import { Text } from "../ui/text";

import { AuthenticationScreen } from "./auth-layout";

// Rosa Emma (C01c, C21b, E-A07): on the client the outcome sits on the band
// and its text in the white card under it; the staff boards draw the outcome
// inside the card, centred, with its actions.
describe("AuthenticationScreen", () => {
  it("draws a client outcome on the band and its text in a white card", async () => {
    const screen = await render(
      <AuthenticationScreen
        // A client's actions stand on 100: a large variant for this stand-in.
        actions={<Text variant="destacado">Iniciar sesión</Text>}
        badge={{ icon: "mail", tone: "primary" }}
        brand={false}
        title="Revisa tu correo"
      >
        <Text variant="cuerpo">Te enviamos un enlace</Text>
      </AuthenticationScreen>,
    );

    expect(screen.getByTestId("screen-header")).toContainElement(
      screen.getByText("Revisa tu correo"),
    );
    // Audit (C01c, kit `resultado`): the title alone on the band, left; the
    // card opens with the 56 pt rosa 100 disc.
    expect(screen.getByText("Revisa tu correo")).not.toHaveStyle({ textAlign: "center" });
    const panel = screen.getByTestId("authentication-panel");
    expect(panel).toHaveStyle({
      alignItems: "flex-start",
      backgroundColor: "transparent",
      borderRadius: 0,
    });
    expect(panel).toContainElement(
      screen.getByTestId("outcome-badge", { includeHiddenElements: true }),
    );
    expect(panel).toContainElement(screen.getByText("Te enviamos un enlace"));
    expect(panel).not.toContainElement(screen.getByText("Iniciar sesión"));
  });

  // E-A07: a staff link page draws its outcome and actions in the access sheet.
  it("draws a staff outcome and its actions inside the access sheet", async () => {
    const screen = await render(
      <AuthenticationScreen
        actions={<Text variant="enlace">Ir a iniciar sesión</Text>}
        badge={{ icon: "check", tone: "success" }}
        staff
        title="Tu cuenta está activa"
      >
        <Text variant="cuerpo">Tu correo quedó verificado.</Text>
      </AuthenticationScreen>,
    );

    const sheet = screen.getByTestId("staff-access-sheet");
    expect(sheet).toContainElement(screen.getByText("Tu cuenta está activa"));
    // Audit SA-02 (E-A07, E-A10): a 56 pt rosa 100 disc and a 24 pt serif title.
    expect(screen.getByTestId("outcome-badge", { includeHiddenElements: true })).toHaveStyle({
      backgroundColor: "#EFE1DD",
      height: 56,
      width: 56,
    });
    expect(screen.getByText("Tu cuenta está activa")).toHaveStyle({
      fontFamily: "CrimsonPro_600SemiBold",
      fontSize: 26,
      textAlign: "center",
    });
    expect(sheet).toContainElement(screen.getByText("Ir a iniciar sesión"));
  });

  it("keeps a form screen's title in its card", async () => {
    const screen = await render(
      <AuthenticationScreen title="Crea tu contraseña">
        <Text variant="cuerpo">Elige una contraseña</Text>
      </AuthenticationScreen>,
    );

    expect(screen.getByTestId("authentication-panel")).toContainElement(
      screen.getByText("Crea tu contraseña"),
    );
    expect(screen.getByText("Crea tu contraseña")).toHaveStyle({
      fontFamily: "Oranienbaum_400Regular",
      fontSize: 34,
    });
  });
});
