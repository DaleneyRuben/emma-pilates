import { render } from "@testing-library/react-native";
import { StyleSheet } from "react-native";

import { InlineError } from "./inline-error";
import { SheetTitle } from "./sheet-title";

function styleOf(node: { props: { style?: unknown } }) {
  return StyleSheet.flatten(node.props.style as never);
}

describe("shared text pieces (follow-up 285)", () => {
  // Audit CH-03: every board titles a sheet in Lora 22 (titulo-bloque).
  it("titles a sheet in titulo-bloque as a header", async () => {
    const screen = await render(<SheetTitle>Elegir otra fecha</SheetTitle>);

    expect(styleOf(screen.getByRole("header", { name: "Elegir otra fecha" }))).toMatchObject({
      fontFamily: "CrimsonPro_600SemiBold",
      fontSize: 24,
    });
  });

  it("says a request's error in cuerpo and a field's in secundario, as alerts", async () => {
    const screen = await render(
      <>
        <InlineError>No pudimos guardar tu teléfono.</InlineError>
        <InlineError field>Escribe un teléfono válido.</InlineError>
      </>,
    );
    const [request, field] = screen.getAllByRole("alert");

    expect(styleOf(request!)).toMatchObject({ fontFamily: "FiraSans_400Regular", fontSize: 15 });
    expect(styleOf(field!)).toMatchObject({ fontFamily: "FiraSans_400Regular", fontSize: 14 });
  });
});
