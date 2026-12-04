import { render } from "@testing-library/react-native";
import { StyleSheet } from "react-native";

import { colors } from "../ui/tokens";
import { FormAlert } from "./auth-parts";

// Redesign audit (client row 10): «Iniciar sesión»'s failure reads in
// destructivo, the same tone as the corrected form error summary.
describe("FormAlert", () => {
  it("draws a white box ruled in destructivo with its icon and words in destructivo", async () => {
    const screen = await render(<FormAlert>Correo o contraseña incorrectos.</FormAlert>);

    expect(StyleSheet.flatten(screen.getByTestId("form-alert").props.style)).toMatchObject({
      backgroundColor: colors.card,
      borderColor: colors.destructivo,
      borderWidth: 1,
    });
    expect(
      screen.getByTestId("form-alert-icon", { includeHiddenElements: true }),
    ).toBeOnTheScreen();
    expect(
      StyleSheet.flatten(screen.getByText("Correo o contraseña incorrectos.").props.style),
    ).toMatchObject({ color: colors.destructivo });
  });

  it("fills rosa 50 on the white access sheet (C01e, C01w3, E-A02)", async () => {
    const screen = await render(
      <FormAlert surface="sheet">Correo o contraseña incorrectos.</FormAlert>,
    );

    expect(StyleSheet.flatten(screen.getByTestId("form-alert").props.style)).toMatchObject({
      backgroundColor: colors.errorSurface,
      borderColor: colors.destructivo,
    });
  });
});
