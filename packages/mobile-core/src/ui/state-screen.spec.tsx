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
      backgroundColor: "#FFFDFA",
      height: 64,
      width: 64,
    });
    const glyph = screen.getByTestId("state-screen-icon-calendar", hidden);
    expect(glyph).toHaveProp("stroke", "#4A4A4A");
    expect(glyph).toHaveProp("width", 28);
    expect(screen.getByText("Aún no tienes reservas")).toHaveStyle({
      ...textVariants["titulo-seccion"],
      color: "#4A4A4A",
      textAlign: "center",
    });
    expect(screen.getByText("Cuando reserves una clase, aparecerá aquí.")).toHaveStyle({
      ...textVariants.cuerpo,
      color: "#4A4A4A",
      textAlign: "center",
    });
    expect(screen.getByText("Aún no tienes reservas")).toHaveProp("accessibilityRole", "header");
  });

  it("says an error in words, with the same glyph on its disc", async () => {
    const screen = await render(
      <StateScreen icon="cross" title="No pudimos confirmar tu pago" tone="error" />,
    );

    expect(screen.getByTestId("state-screen-disc", hidden)).toBeOnTheScreen();
    expect(screen.getByTestId("state-screen-icon-cross", hidden)).toHaveProp("stroke", "#4A4A4A");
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
        <StateScreen icon="card" layout="ground" testID="ground" title="Sin plan activo" />
      </>,
    );

    const bare = StyleSheet.flatten(screen.getByTestId("bare").props.style);
    expect(bare).not.toHaveProperty("flex");
    const ground = StyleSheet.flatten(screen.getByTestId("ground").props.style);
    expect(ground).toMatchObject({ paddingHorizontal: 8, paddingVertical: 24 });
    expect(ground).not.toHaveProperty("backgroundColor");
  });

  it("takes the block's whole width when flush, so its button is as wide as a card (344s)", async () => {
    const screen = await render(
      <StateScreen
        flush
        icon="card"
        layout="ground"
        primaryAction={{ label: "Comprar un plan", onPress: () => undefined }}
        testID="flush"
        title="Aún no tienes un plan."
      />,
    );

    expect(screen.getByTestId("flush")).toHaveStyle({
      alignSelf: "stretch",
      paddingHorizontal: 0,
      paddingVertical: 24,
    });
  });

  it("draws the kit's white tarjeta around the block in the card layout (S21)", async () => {
    const screen = await render(
      <StateScreen icon="card" layout="card" testID="card" title="Sin plan activo" />,
    );

    expect(screen.getByTestId("card")).toHaveStyle({
      backgroundColor: "transparent",
      borderColor: "#DABDB8",
      borderRadius: 0,
      paddingBottom: 8,
    });
    expect(screen.getByText("Sin plan activo").parent).toHaveStyle({ paddingVertical: 24 });
  });

  it("draws a result in the kit's resultado card on a rosa 100 disc", async () => {
    const screen = await render(
      <StateScreen discSize={56} icon="check" layout="result" testID="result" title="Listo" />,
    );

    expect(screen.getByTestId("result")).toHaveStyle({
      alignItems: "center",
      backgroundColor: "transparent",
      borderRadius: 0,
      gap: 10,
      paddingBottom: 20,
      paddingHorizontal: 0,
      paddingTop: 24,
    });
    const disc = StyleSheet.flatten(screen.getByTestId("state-screen-disc", hidden).props.style);
    expect(disc).toMatchObject({ backgroundColor: "#EFE1DD", borderRadius: 28, height: 56 });
    expect(disc).not.toHaveProperty("boxShadow");
    expect(screen.getByText("Listo")).toHaveStyle(textVariants["titulo-seccion"]);
  });

  // 344u: a block with a wide button has no lines and no side padding.
  it.each(["card", "prompt", "result"] as const)(
    "draws a %s with a button without lines, the button as wide as the block",
    async (layout) => {
      const screen = await render(
        <StateScreen
          icon="card"
          layout={layout}
          primaryAction={{ label: "Comprar un plan", onPress: () => undefined }}
          testID="with-button"
          title="Sin plan activo"
        />,
      );

      const block = StyleSheet.flatten(screen.getByTestId("with-button").props.style);
      expect(block.borderTopWidth ?? 0).toBe(0);
      expect(block.borderBottomWidth ?? 0).toBe(0);
      expect(block.paddingHorizontal ?? 0).toBe(0);
      expect(block.paddingTop).toBe(6);
      expect(screen.getByText("Sin plan activo").parent).toHaveStyle({ paddingHorizontal: 0 });
    },
  );

  it("keeps the result disc at 64 pt unless told otherwise", async () => {
    const screen = await render(<StateScreen icon="check" layout="result" title="Listo" />);

    expect(screen.getByTestId("state-screen-disc", hidden)).toHaveStyle({ height: 64, width: 64 });
  });

  it("draws a tablet panel's prompt on its white card with a rosa 50 disc and a titulo-fila title", async () => {
    const screen = await render(
      <StateScreen icon="calendar" layout="prompt" testID="prompt" title="Elige una clase" />,
    );

    // 03Tc, 17T, E-C01T (audit row 32): the prompt draws its own 28 block.
    expect(screen.getByTestId("prompt")).toHaveStyle({
      backgroundColor: "transparent",
      borderRadius: 0,
      gap: 12,
      paddingHorizontal: 0,
      paddingVertical: 28,
    });
    const disc = StyleSheet.flatten(screen.getByTestId("state-screen-disc", hidden).props.style);
    expect(disc).toMatchObject({ backgroundColor: "#FAF7F2", borderColor: "#DABDB8", height: 64 });
    expect(disc).not.toHaveProperty("boxShadow");
    expect(screen.getByText("Elige una clase")).toHaveStyle(textVariants["titulo-fila"]);
  });

  it("draws the drawing in a smaller disc when a board asks for it", async () => {
    const screen = await render(
      <StateScreen figureSize={104} illustration={1} title="Sin pedidos" />,
    );

    expect(screen.getByTestId("state-screen-illustration")).toHaveStyle({
      borderRadius: 52,
      height: 104,
      width: 104,
    });
  });

  it("draws an empty state's drawing in a 148 pt white disc in place of the glyph", async () => {
    const screen = await render(
      <StateScreen icon="calendar" illustration={1} title="Aún no tienes reservas" />,
    );

    expect(screen.getByTestId("state-screen-illustration")).toHaveStyle({
      backgroundColor: "#FFFDFA",
      borderRadius: 74,
      height: 148,
      width: 148,
    });
    expect(screen.queryByTestId("state-screen-disc", hidden)).toBeNull();
  });

  // Item 5b: side.png is the whole drawing, padded so that drawn 150 wide in
  // the 148 pt disc it shows whole; its box follows the file's own aspect.
  it("sizes the drawing by the framed side stretch's aspect", async () => {
    const screen = await render(<StateScreen illustration={1} title="Aún no tienes reservas" />);

    expect(screen.getByTestId("state-screen-figure")).toHaveStyle({ height: 129, width: 150 });
  });
});
