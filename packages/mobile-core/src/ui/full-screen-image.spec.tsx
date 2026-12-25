import { fireEvent, render as renderScreen, within } from "@testing-library/react-native";
import type { ReactElement } from "react";
import { StyleSheet } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { FullScreenImage } from "./full-screen-image";
import { Text } from "./text";
import { colors, radii } from "./tokens";
import { textVariants } from "./type-scale";

// The viewer's own provider starts from its parent's metrics, as in the app.
const metrics = {
  frame: { height: 874, width: 402, x: 0, y: 0 },
  insets: { bottom: 34, left: 0, right: 0, top: 62 },
};
const render = (element: ReactElement) =>
  renderScreen(<SafeAreaProvider initialMetrics={metrics}>{element}</SafeAreaProvider>);

// MOB-062, follow-up 95: the light view of the studio QR.
describe("FullScreenImage", () => {
  // E-D30, C10v: the page title and a «Cerrar» text button share the top row
  // of a white page; the image fills it, with the note under it, on no card.
  it("heads the light view with the page title and a «Cerrar» outline pill", async () => {
    const screen = await render(
      <FullScreenImage
        label="Factura ampliada"
        note="Revisa que se lea el monto."
        onClose={jest.fn()}
        title="Tu factura"
        tone="light"
        uri="data:image/png;base64,AA=="
        visible
      />,
    );

    const title = screen.getByRole("header", { name: "Tu factura" });
    expect(title).toHaveStyle(textVariants["titulo-pagina"]);
    // The kit's outline pill (`boton-chico`, 16 pt ×), as E-D30 and C10v draw it.
    const close = screen.getByRole("button", { name: "Cerrar" });
    expect(within(close).getByText("Cerrar")).toHaveStyle(textVariants["boton-chico"]);
    expect(close).toHaveStyle({
      backgroundColor: colors.card,
      borderColor: colors.borderStrong,
      borderRadius: radii.pill,
      borderWidth: 1,
      minHeight: 44,
      paddingHorizontal: 14,
    });
    expect(screen.getByTestId("glyph-cross", { includeHiddenElements: true })).toHaveProp(
      "width",
      16,
    );
    const top = within(screen.getByTestId("full-screen-image-top"));
    expect(top.getByText("Tu factura")).toBeOnTheScreen();
    expect(top.getByRole("button", { name: "Cerrar" })).toBeOnTheScreen();
    expect(screen.getByTestId("full-screen-image-page")).toHaveStyle({
      backgroundColor: colors.card,
    });
    expect(screen.queryByTestId("full-screen-image-card")).toBeNull();
    // E-D30 (audit 2-143): a ruled box, 420 high.
    expect(screen.getByTestId("full-screen-image-frame")).toHaveStyle({
      borderColor: "#DABDB8",
      borderRadius: 16,
      borderWidth: 1,
      height: 420,
    });
    expect(screen.getByText("Revisa que se lea el monto.")).toBeOnTheScreen();
  });

  // C10a, C10v, E-M09b: the framed view lays the image in a white card on
  // Marfil, the note under the card.
  it("frames the light view's image in a white card on Marfil", async () => {
    const screen = await render(
      <FullScreenImage
        framed
        label="Código QR ampliado"
        note="Guárdalo para elegirlo desde la galería en tu app bancaria."
        onClose={jest.fn()}
        title="QR del estudio"
        tone="light"
        uri="data:image/png;base64,AA=="
        visible
      />,
    );

    expect(screen.getByTestId("full-screen-image-page")).toHaveStyle({
      backgroundColor: "#FAF7F2",
    });
    const card = screen.getByTestId("full-screen-image-card");
    expect(card).toHaveStyle({
      backgroundColor: "transparent",
      borderColor: "#DABDB8",
      borderRadius: 0,
      maxWidth: 480,
      paddingHorizontal: 0,
      paddingVertical: 16,
    });
    expect(within(card).getByLabelText("Código QR ampliado")).toHaveStyle({ borderRadius: 14 });
    expect(within(card).queryByText(/Guárdalo/)).toBeNull();
  });

  // 1-38 (C10v): a phone screenshot came out small inside a square.
  it("tells the picture's own proportions and draws a tall one whole", async () => {
    const onRatio = jest.fn();
    const screen = await render(
      <FullScreenImage
        aspectRatio={0.46}
        framed
        label="Comprobante adjunto"
        onClose={jest.fn()}
        onRatio={onRatio}
        title="Tu comprobante"
        tone="light"
        uri="file:///receipt.jpg"
        visible
      />,
    );

    const image = screen.getByLabelText("Comprobante adjunto");
    await fireEvent(image, "load", { nativeEvent: { source: { height: 2000, width: 920 } } });
    expect(onRatio).toHaveBeenCalledWith(0.46);
    expect(image).toHaveStyle({ aspectRatio: 0.46, width: 236 });
  });

  // 5-14: on a tablet held sideways the picture pushed the note under the button.
  it.each([
    { found: "a tablet held sideways", height: 611, ratio: 0.46, width: 1280, drawn: 221 },
    { found: "a photo on that tablet", height: 611, ratio: 0.75, width: 1280, drawn: 360 },
    { found: "a phone with room", height: 660, ratio: 0.46, width: 390, drawn: 236 },
    { found: "a screen too low to fit it", height: 400, ratio: 0.46, width: 320, drawn: 236 },
  ])("keeps a receipt whole over its note on $found", async ({ drawn, height, ratio, width }) => {
    const screen = await render(
      <FullScreenImage
        aspectRatio={ratio}
        framed
        label="Comprobante adjunto"
        note="Revisa que se lean el monto, la fecha y el destinatario."
        onClose={jest.fn()}
        onRatio={jest.fn()}
        title="Tu comprobante"
        tone="light"
        uri="file:///receipt.jpg"
        visible
      />,
    );
    const laidOut = (h: number, w: number) => ({
      nativeEvent: { layout: { height: h, width: w, x: 0, y: 0 } },
    });

    await fireEvent(
      screen.getByTestId("full-screen-image-scroll"),
      "layout",
      laidOut(height, width),
    );
    await fireEvent(screen.getByText(/^Revisa que se lean/), "layout", laidOut(48, 300));

    const image = StyleSheet.flatten(screen.getByLabelText("Comprobante adjunto").props.style);
    expect(Math.floor(image.width)).toBe(drawn);
    expect(image.aspectRatio).toBe(ratio);
  });

  // Review of batch 2: the centred view's card is 320 wide, under its title.
  it.each([
    { drawn: null, height: 611, ratio: 0.75 },
    { drawn: 308, height: 540, ratio: 0.75 },
    { drawn: 231, height: 611, ratio: 0.48 },
  ])(
    "never draws a photo wider than the centred card ($height high, $ratio)",
    async ({ drawn, height, ratio }) => {
      const screen = await render(
        <FullScreenImage
          aspectRatio={ratio}
          centred
          framed
          label="Comprobante adjunto"
          note="Revisa que se lean el monto, la fecha y el destinatario."
          onClose={jest.fn()}
          onRatio={jest.fn()}
          title="Tu comprobante"
          tone="light"
          uri="file:///receipt.jpg"
          visible
        />,
      );
      const laidOut = (h: number, w: number) => ({
        nativeEvent: { layout: { height: h, width: w, x: 0, y: 0 } },
      });
      await fireEvent(
        screen.getByTestId("full-screen-image-scroll"),
        "layout",
        laidOut(height, 1280),
      );
      await fireEvent(screen.getByText("Tu comprobante"), "layout", laidOut(35, 300));
      await fireEvent(screen.getByText(/^Revisa que se lean/), "layout", laidOut(48, 300));

      const image = StyleSheet.flatten(screen.getByLabelText("Comprobante adjunto").props.style);
      expect(typeof image.width === "number" ? Math.floor(image.width) : null).toBe(drawn);
    },
  );

  it("draws the light view's image whole no wider than a phone column", async () => {
    const screen = await render(
      <FullScreenImage
        aspectRatio={0.7}
        label="Código QR ampliado"
        onClose={jest.fn()}
        title="QR del estudio"
        tone="light"
        uri="data:image/png;base64,AA=="
        visible
      />,
    );

    expect(screen.getByLabelText("Código QR ampliado")).toHaveProp("resizeMode", "contain");
    // On a tablet the image stops at the 480 pt column instead of filling the
    // screen; the column is the image's frame (Testeo 2, tablet landscape).
    expect(screen.getByTestId("full-screen-image-frame")).toHaveStyle({ maxWidth: 480 });
  });

  it("closes from «Cerrar»", async () => {
    const onClose = jest.fn();
    const screen = await render(
      <FullScreenImage label="Comprobante ampliado" onClose={onClose} uri="data:," visible />,
    );

    await fireEvent.press(screen.getByRole("button", { name: "Cerrar" }));

    expect(onClose).toHaveBeenCalled();
  });

  it("shows a banner between the top row and the image", async () => {
    const screen = await render(
      <FullScreenImage
        banner={<Text variant="destacado">QR guardado en tus fotos.</Text>}
        label="Código QR ampliado"
        onClose={jest.fn()}
        title="QR del estudio"
        tone="light"
        uri="data:image/png;base64,AA=="
        visible
      />,
    );

    const order = screen
      .getAllByText(/QR del estudio|QR guardado en tus fotos\./)
      .map((node) => node.props.children as string);
    expect(order).toEqual(["QR del estudio", "QR guardado en tus fotos."]);
    expect(screen.getByLabelText("Código QR ampliado")).toBeOnTheScreen();
  });

  // Follow-up 361 (13C): the payment's QR, big, with how much to pay.
  it("centres the title and its lead over the image, and an outcome under it", async () => {
    const onClose = jest.fn();
    const screen = await render(
      <FullScreenImage
        centred
        framed
        label="Código QR ampliado"
        lead={<Text variant="titulo-46">Bs 1.862</Text>}
        onClose={onClose}
        title="QR del estudio"
        tone="light"
        under={<Text variant="paso-15">QR guardado en tus fotos.</Text>}
        uri="data:image/png;base64,AA=="
        visible
      />,
    );

    const page = within(screen.getByTestId("full-screen-image-scroll"));
    expect(page.getByRole("header", { name: "QR del estudio" })).toHaveStyle({
      ...textVariants["titulo-seccion"],
      textAlign: "center",
    });
    expect(page.getByText("Bs 1.862")).toBeOnTheScreen();
    expect(page.getByText("QR guardado en tus fotos.")).toBeOnTheScreen();
    expect(screen.getByTestId("full-screen-image-card")).toHaveStyle({
      maxWidth: 320,
      padding: 20,
    });
    await fireEvent.press(screen.getByRole("button", { name: "Cerrar" }));
    expect(onClose).toHaveBeenCalled();
  });
});
