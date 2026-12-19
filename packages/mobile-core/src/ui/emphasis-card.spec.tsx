import { fireEvent, render } from "@testing-library/react-native";

import { DetailPanelContext } from "./detail-panel-context";
import { EmphasisCard, OnEmphasisButton } from "./emphasis-card";
import { Text } from "./text";
import { textVariants } from "./type-scale";

// Follow-up 225 §5 and the boards' Inicio and Detalle del Plan hero cards.
describe("EmphasisCard", () => {
  it("draws the 600 hero at radius 24 and padding 20 with white text", async () => {
    const onPress = jest.fn();
    const screen = await render(
      <EmphasisCard
        action={{ label: "Comprar un plan", onPress }}
        eyebrow="Tu plan · 12 clases"
        note="Mat y Reformer · paga por QR o en el estudio"
        pill="Desde Bs 80"
        testID="hero"
        title="Elige tu plan y empieza a moverte"
      />,
    );

    expect(screen.getByTestId("hero")).toHaveStyle({
      backgroundColor: "#DABDB8",
      borderRadius: 24,
      gap: 8,
      padding: 20,
    });
    // Follow-up 285: etiqueta, pastilla, titulo-bloque and cuerpo, all white.
    expect(screen.getByText("Tu plan · 12 clases")).toHaveStyle({
      ...textVariants.etiqueta,
      color: "#6A4643",
    });
    // FIX-089: a normal fact on the hero is white text, not a pill.
    expect(screen.getByText("Desde Bs 80")).toHaveStyle({
      ...textVariants.pastilla,
      color: "#6A4643",
    });
    expect(screen.getByText("Desde Bs 80").parent).not.toHaveStyle({ borderRadius: 999 });
    expect(screen.getByText("Elige tu plan y empieza a moverte")).toHaveStyle({
      ...textVariants["titulo-bloque"],
      color: "#6A4643",
    });
    expect(screen.getByText("Mat y Reformer · paga por QR o en el estudio")).toHaveStyle({
      ...textVariants.cuerpo,
      color: "#6A4643",
    });
    await fireEvent.press(screen.getByRole("button", { name: "Comprar un plan" }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it("holds custom content and leaves out what it is not given", async () => {
    const screen = await render(
      <EmphasisCard testID="hero">
        <Text tone="onRose" variant="cuerpo">
          9 clases restantes
        </Text>
      </EmphasisCard>,
    );

    expect(screen.getByText("9 clases restantes")).toBeOnTheScreen();
    expect(screen.queryByRole("button")).toBeNull();
  });
});

describe("OnEmphasisButton", () => {
  it("is a 44 pt white pill with an ink boton label", async () => {
    const screen = await render(<OnEmphasisButton label="Comprar un plan" onPress={jest.fn()} />);

    expect(screen.getByRole("button", { name: "Comprar un plan" })).toHaveStyle({
      alignSelf: "flex-start",
      backgroundColor: "#FFFDFA",
      borderRadius: 999,
      minHeight: 44,
      paddingHorizontal: 20,
    });
    expect(screen.getByText("Comprar un plan")).toHaveStyle({
      ...textVariants.boton,
      color: "#4A4A4A",
    });
  });

  // Board D32T (rule 19): beside a list that holds the hero, a `whiteInPanel`
  // hero is a white card with ink words, its gradient cleared.
  it("turns white with ink words inside a detail panel when asked", async () => {
    const screen = await render(
      <DetailPanelContext.Provider value>
        <EmphasisCard eyebrow="Vas a pagar" testID="hero" whiteInPanel />
      </DetailPanelContext.Provider>,
    );

    expect(screen.getByTestId("hero")).toHaveStyle({
      backgroundColor: "transparent",
      experimental_backgroundImage: [],
    });
    expect(screen.getByText("Vas a pagar")).toHaveStyle({ color: "#4A4A4A" });
  });
});
