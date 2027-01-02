import { fireEvent, render, waitFor } from "@testing-library/react-native";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Dimensions, StyleSheet } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { PrimaryButton } from "../ui/primary-button";
import { colors } from "../ui/tokens";
import { textVariants } from "../ui/type-scale";
import { PdfInvoice } from "./pdf-invoice";

/** A PNG header for an A4 page 1400 × 1980 (only the IHDR size is read). */
const pngPage = () => {
  const bytes = new Uint8Array(24);
  bytes.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13, 0x49, 0x48, 0x44, 0x52]);
  new DataView(bytes.buffer).setUint32(16, 1400);
  new DataView(bytes.buffer).setUint32(20, 1980);
  return bytes;
};

const fetcher = jest.fn(() =>
  Promise.resolve(
    new Response(pngPage(), { headers: { "Content-Type": "image/png", "X-Page-Count": "2" } }),
  ),
) as unknown as typeof globalThis.fetch;

const sized = (width: number, height: number) =>
  jest.spyOn(Dimensions, "get").mockReturnValue({ fontScale: 1, height, scale: 2, width });

async function openViewer(width: number, height: number, insets = { top: 44, bottom: 34 }) {
  sized(width, height);
  const screen = await render(
    <SafeAreaProvider
      initialMetrics={{
        frame: { height, width, x: 0, y: 0 },
        insets: { ...insets, left: 0, right: 0 },
      }}
    >
      <QueryClientProvider client={new QueryClient()}>
        <PdfInvoice
          cacheKey={["invoice", `light-${width}`]}
          fetcher={fetcher}
          fileName="factura-131.pdf"
          footer={<PrimaryButton label="Descargar" onPress={jest.fn()} />}
          pageUrl={(page) => `/invoices/payment-1/file/pages/${page}`}
        />
      </QueryClientProvider>
    </SafeAreaProvider>,
  );
  await fireEvent.press(await screen.findByRole("button", { name: "Ver la factura, 2 páginas" }));
  await waitFor(() => expect(screen.getByLabelText("Página 2 de 2")).toBeOnTheScreen());
  return screen;
}

const styleOf = (element: { props: { style?: unknown } }) =>
  StyleSheet.flatten(element.props.style);

// Follow-up 341a (owner approved 2026-12-17): the invoice viewer sits on the
// screens' own light ground, the pages as white cards with the Rosa arcilla
// rule and the card shadow; the ✕ and the counter in Rosa profundo (C17v,
// E-D29). Follow-up 341: on a tablet the pages, the header and the button
// share one centred column, 560 pt in portrait, as wide as a page that fits
// the height in landscape (E-D29T, E-D29TH, 17Tv).
describe("the light invoice viewer", () => {
  afterEach(() => jest.restoreAllMocks());

  // STB-011: «Factura · 1 …» beside «Cerrar» on a 320 pt phone.
  it("shrinks the title to keep the count whole on a narrow phone", async () => {
    const screen = await openViewer(320, 693);

    expect(screen.getByText("Factura · 1 de 2").props).toMatchObject({
      adjustsFontSizeToFit: true,
      minimumFontScale: 0.5,
      numberOfLines: 1,
    });
  });

  it("draws the pages as cards on the screens' light ground", async () => {
    const screen = await openViewer(390, 844);

    expect(styleOf(screen.getByTestId("pdf-invoice-ground"))).toMatchObject({
      backgroundColor: colors.background,
    });
    expect(styleOf(screen.getByTestId("pdf-invoice-page-1"))).toMatchObject({
      backgroundColor: colors.card,
      borderColor: colors.borderStrong,
      borderRadius: 8,
      borderWidth: 1,
    });
    expect(styleOf(screen.getByText("Factura · 1 de 2"))).toMatchObject({ color: colors.text });
    // R17: the same title and «Cerrar» as a picture in full screen.
    expect(screen.getByRole("header", { name: "Factura · 1 de 2" })).toHaveStyle(
      textVariants["titulo-pagina"],
    );
    expect(screen.getByText("Cerrar")).toBeOnTheScreen();
  });

  it("keeps the phone's pages 16 pt from each edge", async () => {
    const screen = await openViewer(390, 844);

    expect(styleOf(screen.getByTestId("pdf-invoice-column"))).toMatchObject({ width: 358 });
  });

  // Independent review: the button keeps 16 pt from the bottom edge where
  // there is no home indicator to stand it off (an iPhone SE, Android).
  it("keeps the button 16 pt from the bottom without a home indicator", async () => {
    const screen = await openViewer(375, 667, { top: 20, bottom: 0 });

    expect(styleOf(screen.getByTestId("pdf-invoice-column"))).toMatchObject({
      paddingBottom: 16,
    });
  });

  it("adds nothing over a home indicator", async () => {
    const screen = await openViewer(390, 844);

    expect(screen.getByTestId("pdf-invoice-column")).not.toHaveStyle({ paddingBottom: 16 });
  });

  it("centres a 560 pt column on a tablet in portrait", async () => {
    const screen = await openViewer(834, 1194);

    expect(styleOf(screen.getByTestId("pdf-invoice-column"))).toMatchObject({ width: 560 });
  });

  it("narrows the column to a page that fits the height in landscape", async () => {
    const screen = await openViewer(1194, 834);

    // E-D29TH: 834 less the bars (44 + 34), the header (44), the button
    // (52) and their two 12 pt gaps leave 636 pt. Testeo 2: less the pages'
    // own 12 pt bottom padding too, or the page scrolled ~11 pt and a pinch
    // back left it higher than it opened: 624 pt, a 441 pt A4 page.
    expect(styleOf(screen.getByTestId("pdf-invoice-column"))).toMatchObject({ width: 441 });
  });

  // Final round 2, finding 1 (Pilates_Tablet): a zoomed page may use the
  // whole width; the pages area spans the screen and keeps the cards in
  // the column with its side padding.
  it("lets a zoomed page use the whole width beside the column", async () => {
    const screen = await openViewer(1194, 834);
    const gutter = (1194 - 441) / 2;

    expect(styleOf(screen.getByTestId("pdf-invoice-pages-area"))).toMatchObject({
      marginHorizontal: -gutter,
    });
    // Final round 2, 11.5 on iOS: the pages are as wide as the column and
    // stand centred while narrower, so no gutter is ever zoomed into view.
    const pages = screen.getByTestId("pdf-invoice-pages");
    expect(pages).toHaveProp("showsVerticalScrollIndicator", false);
    const content = StyleSheet.flatten(pages.props.contentContainerStyle);
    // At least the view's height, so a single page is centred only across,
    // never down the middle (independent review).
    expect(content).toMatchObject({ flexGrow: 1, width: 441 });
    expect(content.paddingHorizontal).toBeUndefined();
  });

  // Owner's iPhone, 2026-12-26: iOS reused the viewer's scroll view with the
  // side inset `centerContent` leaves on it, and the next sheet stood 16 pt to
  // the right. An inset given as a prop is taken off with it.
  it("centres the pages with an inset of its own, never with centerContent", async () => {
    const screen = await openViewer(402, 874);
    const pages = () => screen.getByTestId("pdf-invoice-pages");
    const sides = (left: number) => ({ bottom: 0, left, right: left, top: 0 });
    const zoomTo = (zoomScale: number) =>
      fireEvent.scroll(pages(), {
        nativeEvent: {
          contentOffset: { x: 0, y: 0 },
          layoutMeasurement: { height: 656, width: 402 },
          zoomScale,
        },
      });

    expect(pages()).not.toHaveProp("centerContent");
    // None at first, so the same inset applies again on a reused scroll view.
    expect(pages()).toHaveProp("contentInset", sides(0));
    await fireEvent(screen.getByTestId("pdf-invoice-viewport"), "layout", {
      nativeEvent: { layout: { height: 656, width: 402, x: 0, y: 0 } },
    });
    expect(pages()).toHaveProp("contentInset", sides(16));

    await zoomTo(2);
    expect(pages()).toHaveProp("contentInset", sides(0));
    await zoomTo(1);
    expect(pages()).toHaveProp("contentInset", sides(16));
  });

  // Testeo 2 (iPad): the frame's Modal declared portrait only.
  it("follows the screen into landscape", async () => {
    const screen = await openViewer(1194, 834);

    expect(screen.getByTestId("pdf-invoice-viewer")).toHaveProp("supportedOrientations", [
      "portrait",
      "landscape",
    ]);
  });

  it("keeps the phone's 16 pt sides", async () => {
    const screen = await openViewer(390, 844);

    expect(styleOf(screen.getByTestId("pdf-invoice-pages-area"))).toMatchObject({
      marginHorizontal: -16,
    });
    expect(
      StyleSheet.flatten(screen.getByTestId("pdf-invoice-pages").props.contentContainerStyle),
    ).toMatchObject({ width: 358 });
  });
});
