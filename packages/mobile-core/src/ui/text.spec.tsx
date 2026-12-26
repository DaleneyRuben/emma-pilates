import { render } from "@testing-library/react-native";
import { Platform, StyleSheet, type TextStyle } from "react-native";

import { Text, type TextLayoutStyle } from "./text";

function styleOf(node: { props: { style?: unknown } }) {
  return StyleSheet.flatten(node.props.style as never);
}

describe("Text", () => {
  it("draws its variant in ink by default", async () => {
    const screen = await render(<Text variant="cuerpo">Tu clase está confirmada.</Text>);

    expect(styleOf(screen.getByText("Tu clase está confirmada."))).toEqual({
      color: "#4A4A4A",
      fontFamily: "FiraSans_400Regular",
      fontSize: 16,
      lineHeight: 22,
    });
  });

  it("draws white on 600 with the onDark tone", async () => {
    const screen = await render(
      <Text tone="onDark" variant="titulo-seccion">
        Reformer
      </Text>,
    );

    expect(styleOf(screen.getByText("Reformer"))).toMatchObject({
      color: "#FFFDFA",
      fontFamily: "FiraSans_600SemiBold",
      fontSize: 20,
    });
  });

  it("caps the phone's text size at 1.3 and lets a caller lower it, never raise it", async () => {
    const screen = await render(
      <>
        <Text variant="cuerpo">Uno</Text>
        <Text maxFontSizeMultiplier={1.1} variant="cuerpo">
          Dos
        </Text>
        <Text maxFontSizeMultiplier={3} variant="cuerpo">
          Tres
        </Text>
      </>,
    );

    expect(screen.getByText("Uno")).toHaveProp("maxFontSizeMultiplier", 1.3);
    expect(screen.getByText("Dos")).toHaveProp("maxFontSizeMultiplier", 1.1);
    expect(screen.getByText("Tres")).toHaveProp("maxFontSizeMultiplier", 1.3);
  });

  it("keeps layout from the caller's style and strikes through on request", async () => {
    const screen = await render(
      <Text strike style={{ marginTop: 4, textAlign: "center" }} variant="secundario">
        Bs 450
      </Text>,
    );

    expect(styleOf(screen.getByText("Bs 450"))).toMatchObject({
      fontSize: 14,
      marginTop: 4,
      textAlign: "center",
      textDecorationLine: "line-through",
    });
  });

  describe("a title in the display face on Android, which cuts what leaves its lines", () => {
    afterEach(() => jest.restoreAllMocks());

    it("gives the «p» and the «g» room without moving what follows", async () => {
      jest.replaceProperty(Platform, "OS", "android");
      const screen = await render(
        <>
          <Text variant="titulo-pagina">por cada amiga</Text>
          <Text style={{ marginBottom: 12, paddingBottom: 2 }} variant="titulo-pagina">
            Elige tu plan
          </Text>
          <Text style={{ marginVertical: 10 }} variant="titulo-pagina">
            Pago
          </Text>
        </>,
      );

      expect(screen.getByText("por cada amiga")).toHaveStyle({
        lineHeight: 37,
        marginBottom: -2,
        paddingBottom: 2,
      });
      expect(screen.getByText("Elige tu plan")).toHaveStyle({ marginBottom: 10, paddingBottom: 4 });
      expect(screen.getByText("Pago")).toHaveStyle({ marginBottom: 8, paddingBottom: 2 });
    });

    it("leaves the other faces, and iOS, as they are", async () => {
      const ios = await render(<Text variant="titulo-pagina">amiga</Text>);
      expect(styleOf(ios.getByText("amiga"))).not.toHaveProperty("paddingBottom");

      jest.replaceProperty(Platform, "OS", "android");
      const android = await render(<Text variant="titulo-seccion">Mi plan</Text>);
      expect(styleOf(android.getByText("Mi plan"))).not.toHaveProperty("paddingBottom");
    });
  });

  it("keeps its variant and tone over a style typed loosely", async () => {
    // A `TextStyle` variable passes the type check; the variant still wins.
    const loose: TextStyle = {
      color: "#000000",
      fontSize: 9,
      fontWeight: "700",
      marginTop: 4,
      opacity: 0.5,
    };
    const screen = await render(
      <Text style={loose as TextLayoutStyle} variant="cuerpo">
        Hola
      </Text>,
    );

    expect(styleOf(screen.getByText("Hola"))).toMatchObject({
      color: "#4A4A4A",
      fontSize: 16,
      marginTop: 4,
    });
    expect(styleOf(screen.getByText("Hola"))).not.toHaveProperty("fontWeight");
    expect(styleOf(screen.getByText("Hola"))).not.toHaveProperty("opacity");
  });

  it("refuses typography, colour and opacity in its style", () => {
    // Type-level checks: each line fails to compile without its directive.
    // @ts-expect-error fontSize belongs to the variant
    void (<Text style={{ fontSize: 18 }} variant="cuerpo" />);
    // @ts-expect-error fontFamily belongs to the variant
    void (<Text style={{ fontFamily: "Lora_400Regular" }} variant="cuerpo" />);
    // @ts-expect-error fontWeight belongs to the face file
    void (<Text style={{ fontWeight: "700" }} variant="cuerpo" />);
    // @ts-expect-error colour is the tone prop
    void (<Text style={{ color: "#000" }} variant="cuerpo" />);
    // @ts-expect-error text is never transparent (rule 5)
    void (<Text style={{ opacity: 0.5 }} variant="cuerpo" />);
    // @ts-expect-error line height comes with the variant (rule 9)
    void (<Text style={{ lineHeight: 30 }} variant="cuerpo" />);
    // @ts-expect-error capitals come only from etiqueta (rule 8)
    void (<Text style={{ textTransform: "uppercase" }} variant="cuerpo" />);
    // @ts-expect-error every text names its variant
    void (<Text>Sin variante</Text>);

    expect(true).toBe(true);
  });
});
