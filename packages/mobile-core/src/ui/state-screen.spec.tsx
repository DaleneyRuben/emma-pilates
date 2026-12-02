import { fireEvent, render } from "@testing-library/react-native";
import { StyleSheet } from "react-native";

import { StateScreen } from "./state-screen";
import { textVariants } from "./type-scale";
import { Text } from "./text";

const hidden = { includeHiddenElements: true };

// Redesign (kit `states.cjs`): every empty, pending, success, or error state
// stands on the ground, centred, with its glyph on a white disc (or an empty
// state's drawing), a serif titulo-bloque title and a cuerpo note.
describe("StateScreen", () => {
  it("draws the glyph on a white disc, a titulo-bloque title, and a cuerpo note on the ground", async () => {
    const screen = await render(
      <StateScreen
        icon="calendar"
        note="Cuando reserves una clase, aparecerá aquí."
        testID="state"
        title="Aún no tienes reservas"
      />,
    );

    expect(screen.getByTestId("state")).toHaveStyle({ flex: 1 });
    const block = screen.getByText("Aún no tienes reservas").parent;
    expect(block).toHaveStyle({ alignItems: "center", gap: 10 });
    expect(StyleSheet.flatten(block?.props.style)).not.toHaveProperty("backgroundColor");
    expect(screen.getByTestId("state-screen-disc", hidden)).toHaveStyle({
      backgroundColor: "#FFFBFB",
      height: 64,
      width: 64,
    });
    const glyph = screen.getByTestId("state-screen-icon-calendar", hidden);
    expect(glyph).toHaveProp("stroke", "#93615D");
    expect(glyph).toHaveProp("width", 28);
    expect(screen.getByText("Aún no tienes reservas")).toHaveStyle({
      ...textVariants["titulo-bloque"],
      color: "#93615D",
      textAlign: "center",
    });
    expect(screen.getByText("Cuando reserves una clase, aparecerá aquí.")).toHaveStyle({
      ...textVariants.cuerpo,
      color: "#93615D",
      textAlign: "center",
    });
    expect(screen.getByText("Aún no tienes reservas")).toHaveProp("accessibilityRole", "header");
  });

  it("says an error in words, with the same glyph on its disc", async () => {
    const screen = await render(
      <StateScreen icon="cross" title="No pudimos confirmar tu pago" tone="error" />,
    );

    expect(screen.getByTestId("state-screen-disc", hidden)).toBeOnTheScreen();
    expect(screen.getByTestId("state-screen-icon-cross", hidden)).toHaveProp("stroke", "#93615D");
  });

  it("puts a primary button and an optional text button under the note", async () => {
    const book = jest.fn();
    const home = jest.fn();
    const screen = await render(
      <StateScreen
        icon="hourglass"
        note="Te avisaremos apenas esté listo."
        primaryAction={{ label: "Volver al inicio", onPress: home, testID: "go-home" }}
        textAction={{ label: "Ver mis pagos", onPress: book }}
        title="Tu pago está en revisión"
      >
        <Text variant="cuerpo">Detalles</Text>
      </StateScreen>,
    );

    const primary = screen.getByTestId("go-home");
    expect(primary).toHaveStyle({ backgroundColor: "#93615D", borderRadius: 18 });
    await fireEvent.press(primary);
    expect(home).toHaveBeenCalledTimes(1);
    expect(screen.getByText("Ver mis pagos")).toHaveStyle({ color: "#93615D" });
    await fireEvent.press(screen.getByRole("button", { name: "Ver mis pagos" }));
    expect(book).toHaveBeenCalledTimes(1);
    expect(screen.getByText("Detalles")).toBeOnTheScreen();
    expect(screen.getByTestId("state-screen-actions")).toHaveStyle({ alignSelf: "stretch" });
  });

  it("stands in a list as the same block, without filling the screen", async () => {
    const screen = await render(
      <>
        <StateScreen icon="bell" layout="inList" testID="bare" title="Sin avisos" />
        <StateScreen icon="card" layout="card" testID="card" title="Sin plan activo" />
      </>,
    );

    const bare = StyleSheet.flatten(screen.getByTestId("bare").props.style);
    expect(bare).not.toHaveProperty("flex");
    expect(screen.getByTestId("card")).toHaveStyle({ paddingHorizontal: 8, paddingVertical: 24 });
  });

  it("draws an empty state's drawing in a 148 pt white disc in place of the glyph", async () => {
    const screen = await render(
      <StateScreen icon="calendar" illustration={1} title="Aún no tienes reservas" />,
    );

    expect(screen.getByTestId("state-screen-illustration")).toHaveStyle({
      backgroundColor: "#FFFBFB",
      borderRadius: 74,
      height: 148,
      width: 148,
    });
    expect(screen.queryByTestId("state-screen-disc", hidden)).toBeNull();
  });
});
