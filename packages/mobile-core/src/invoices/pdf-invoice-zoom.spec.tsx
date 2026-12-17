import { act, fireEvent, render, within } from "@testing-library/react-native";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Platform } from "react-native";
import { State } from "react-native-gesture-handler";
import { fireGestureHandler, getByGestureTestId } from "react-native-gesture-handler/jest-utils";
import { getAnimatedStyle } from "react-native-reanimated";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { PdfInvoice } from "./pdf-invoice";

// AFT-014: the dark viewer of a PDF invoice (C17v in the Client app, E-D29 in
// the Staff app) zooms with a pinch on Android too. iOS keeps the
// ScrollView's own zoom; Android has none, so a pinch scales the pages, a
// drag moves the zoomed page, and a double tap zooms in or back out.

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

const metrics = {
  frame: { height: 874, width: 402, x: 0, y: 0 },
  insets: { bottom: 34, left: 0, right: 0, top: 62 },
};

const openViewer = async () => {
  const screen = await render(
    <SafeAreaProvider initialMetrics={metrics}>
      <QueryClientProvider client={new QueryClient()}>
        <PdfInvoice
          cacheKey={["invoice", "payment-1"]}
          fetcher={fetcher}
          fileName="Factura 204.pdf"
          pageUrl={(page) => `/invoices/payment-1/file/pages/${page}`}
        />
      </QueryClientProvider>
    </SafeAreaProvider>,
  );
  await fireEvent.press(await screen.findByRole("button", { name: "Ver la factura, 2 páginas" }));
  const viewer = within(await screen.findByTestId("pdf-invoice-viewer"));
  await viewer.findByLabelText("Página 2 de 2");
  // The viewport the pages are drawn in, 400 × 700 pt.
  await fireEvent(viewer.getByTestId("pdf-invoice-viewport"), "layout", {
    nativeEvent: { layout: { height: 700, width: 400, x: 0, y: 0 } },
  });
  return { screen, viewer };
};

const zoomOf = (viewer: ReturnType<typeof within>) =>
  getAnimatedStyle(viewer.getByTestId("pdf-invoice-zoom")).transform as unknown as readonly Record<
    string,
    number
  >[];

const transformValue = (viewer: ReturnType<typeof within>, key: string) =>
  zoomOf(viewer).find((part) => key in part)?.[key];

const pinch = (scale: number, focalX = 200, focalY = 350) =>
  act(() =>
    fireGestureHandler(getByGestureTestId("pdf-invoice-pinch"), [
      { state: State.BEGAN, scale: 1, focalX, focalY },
      { state: State.ACTIVE, scale: 1, focalX, focalY },
      { state: State.ACTIVE, scale, focalX, focalY },
      { state: State.END, scale, focalX, focalY },
    ]),
  );

const doubleTap = (x = 200, y = 350) =>
  act(() =>
    fireGestureHandler(getByGestureTestId("pdf-invoice-double-tap"), [
      { state: State.BEGAN, x, y },
      { state: State.ACTIVE, x, y },
      { state: State.END, x, y },
    ]),
  );

describe("The PDF viewer's zoom on Android", () => {
  beforeEach(() => {
    jest.replaceProperty(Platform, "OS", "android");
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("zooms the pages with a pinch and holds the pages still while zoomed", async () => {
    const { viewer } = await openViewer();

    expect(transformValue(viewer, "scale")).toBe(1);
    expect(viewer.getByTestId("pdf-invoice-pages")).toHaveProp("scrollEnabled", true);

    await pinch(2.5);

    expect(transformValue(viewer, "scale")).toBe(2.5);
    expect(viewer.getByTestId("pdf-invoice-pages")).toHaveProp("scrollEnabled", false);
  });

  it("zooms at most four times and never below the page's size", async () => {
    const { viewer } = await openViewer();

    await pinch(9);
    expect(transformValue(viewer, "scale")).toBe(4);

    await pinch(0.1);
    expect(transformValue(viewer, "scale")).toBe(1);
    expect(viewer.getByTestId("pdf-invoice-pages")).toHaveProp("scrollEnabled", true);
  });

  it("keeps the pinched point under the fingers", async () => {
    const { viewer } = await openViewer();

    // 100 pt right of and 50 pt above the viewport's centre, to 2×.
    await pinch(2, 300, 300);

    expect(transformValue(viewer, "translateX")).toBe(-100);
    expect(transformValue(viewer, "translateY")).toBe(50);
  });

  // Review of PR #458: two fingers both zoom and move the page; the pinch
  // carries the move itself, so the one-finger drag never fights it.
  it("moves the zoomed page with the two pinching fingers", async () => {
    const { viewer } = await openViewer();
    await pinch(2);

    await act(() =>
      fireGestureHandler(getByGestureTestId("pdf-invoice-pinch"), [
        { state: State.BEGAN, scale: 1, focalX: 200, focalY: 350 },
        { state: State.ACTIVE, scale: 1, focalX: 200, focalY: 350 },
        { state: State.ACTIVE, scale: 1, focalX: 260, focalY: 310 },
        { state: State.END, scale: 1, focalX: 260, focalY: 310 },
      ]),
    );

    expect(transformValue(viewer, "scale")).toBe(2);
    expect(transformValue(viewer, "translateX")).toBe(60);
    expect(transformValue(viewer, "translateY")).toBe(-40);
  });

  it("moves the zoomed page with a drag, only as far as its edges", async () => {
    const { viewer } = await openViewer();
    await pinch(2);

    await act(() =>
      fireGestureHandler(getByGestureTestId("pdf-invoice-pan"), [
        { state: State.BEGAN, translationX: 0, translationY: 0 },
        { state: State.ACTIVE, translationX: 0, translationY: 0 },
        { state: State.ACTIVE, translationX: 500, translationY: -120 },
        { state: State.END, translationX: 500, translationY: -120 },
      ]),
    );

    // At 2× a 400 × 700 viewport hides 200 pt past each side, 350 past top and bottom.
    expect(transformValue(viewer, "translateX")).toBe(200);
    expect(transformValue(viewer, "translateY")).toBe(-120);
  });

  it("zooms in with a double tap and back out with another", async () => {
    const { viewer } = await openViewer();

    await doubleTap();
    expect(transformValue(viewer, "scale")).toBe(2);
    expect(viewer.getByTestId("pdf-invoice-pages")).toHaveProp("scrollEnabled", false);

    await doubleTap();
    expect(transformValue(viewer, "scale")).toBe(1);
    expect(transformValue(viewer, "translateX")).toBe(0);
    expect(viewer.getByTestId("pdf-invoice-pages")).toHaveProp("scrollEnabled", true);
  });

  it("opens again at the page's size", async () => {
    const { screen, viewer } = await openViewer();
    await pinch(3);

    await fireEvent.press(viewer.getByRole("button", { name: "Cerrar" }));
    await fireEvent.press(await screen.findByRole("button", { name: "Ver la factura, 2 páginas" }));

    const reopened = within(await screen.findByTestId("pdf-invoice-viewer"));
    expect(transformValue(reopened, "scale")).toBe(1);
  });
});

describe("The PDF viewer's zoom on iOS", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("keeps the ScrollView's own pinch zoom up to four times", async () => {
    jest.replaceProperty(Platform, "OS", "ios");
    const { viewer } = await openViewer();

    const pages = viewer.getByTestId("pdf-invoice-pages");
    expect(pages).toHaveProp("maximumZoomScale", 4);
    expect(pages).toHaveProp("minimumZoomScale", 1);
  });
});
