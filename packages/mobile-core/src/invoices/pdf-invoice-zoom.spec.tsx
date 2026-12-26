import { act, fireEvent, render, within } from "@testing-library/react-native";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Dimensions, Platform, StyleSheet } from "react-native";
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

const openViewer = async (
  frame = { height: 874, width: 402 },
  viewport = { height: 700, width: 400 },
) => {
  jest
    .spyOn(Dimensions, "get")
    .mockReturnValue({ fontScale: 1, height: frame.height, scale: 2, width: frame.width });
  const screen = await render(
    <SafeAreaProvider initialMetrics={{ ...metrics, frame: { ...frame, x: 0, y: 0 } }}>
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
  // The viewport the pages are drawn in: on the phone 400 × 700 pt, which
  // less the 16 pt on each side leaves a 368 pt page.
  await fireEvent(viewer.getByTestId("pdf-invoice-viewport"), "layout", {
    nativeEvent: { layout: { ...viewport, x: 0, y: 0 } },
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

// Two tall pages, the second starting 1000 pt down: the counter turns to
// «2 de 2» once a third of the view's height reaches past 1000.
const layOutPages = async (viewer: ReturnType<typeof within>) => {
  for (const [page, y] of [
    [1, 0],
    [2, 1000],
  ] as const) {
    await fireEvent(viewer.getByTestId(`pdf-invoice-page-${page}`), "layout", {
      nativeEvent: { layout: { height: 990, width: 400, x: 0, y } },
    });
  }
  await fireEvent(viewer.getByTestId("pdf-invoice-pages"), "contentSizeChange", 400, 2000);
};

const drag = (translationY: number) =>
  act(() =>
    fireGestureHandler(getByGestureTestId("pdf-invoice-pan"), [
      { state: State.BEGAN, translationX: 0, translationY: 0 },
      { state: State.ACTIVE, translationX: 0, translationY: 0 },
      { state: State.ACTIVE, translationX: 0, translationY },
      { state: State.END, translationX: 0, translationY },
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
    expect(viewer.getByTestId("pdf-invoice-pages")).toHaveProp(
      "showsVerticalScrollIndicator",
      false,
    );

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

    // Final round 2, 11.5: the page, not the viewport, sets the side edges.
    // The 400 pt viewport holds a 368 pt page (16 pt each side): at 2× it is
    // 736 pt wide, so it moves 168 pt; 350 past the top and bottom.
    expect(transformValue(viewer, "translateX")).toBe(168);
    expect(transformValue(viewer, "translateY")).toBe(-120);
  });

  // Final round 2, 11.5 (Pilates_Tablet landscape): a hard pan right left
  // the gutter blank on the left, and a 2× page used ~1830 of 2420 px.
  describe("on a tablet in landscape", () => {
    const openTablet = async () => {
      const opened = await openViewer({ height: 834, width: 1194 }, { height: 700, width: 1194 });
      const column = StyleSheet.flatten(opened.viewer.getByTestId("pdf-invoice-column").props.style)
        .width as number;
      return { ...opened, column };
    };
    const dragX = (translationX: number) =>
      act(() =>
        fireGestureHandler(getByGestureTestId("pdf-invoice-pan"), [
          { state: State.BEGAN, translationX: 0, translationY: 0 },
          { state: State.ACTIVE, translationX: 0, translationY: 0 },
          { state: State.ACTIVE, translationX, translationY: 0 },
          { state: State.END, translationX, translationY: 0 },
        ]),
      );

    it("zooms a double-tapped page to the screen's whole width", async () => {
      const { viewer, column } = await openTablet();

      await doubleTap(597, 350);

      expect(transformValue(viewer, "scale")).toBeCloseTo(1194 / column, 5);
      // Edge to edge, a drag either way has nowhere to go.
      await dragX(800);
      expect(transformValue(viewer, "translateX")).toBeCloseTo(0, 5);
      await dragX(-800);
      expect(transformValue(viewer, "translateX")).toBeCloseTo(0, 5);
    });

    it("never pans the zoomed page off its own edge", async () => {
      const { viewer, column } = await openTablet();
      await pinch(4, 597, 350);

      await dragX(3000);
      expect(transformValue(viewer, "translateX")).toBeCloseTo((column * 4 - 1194) / 2, 5);
      await dragX(-6000);
      expect(transformValue(viewer, "translateX")).toBeCloseTo(-(column * 4 - 1194) / 2, 5);
    });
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

  // Partial round of PR #458 (1.A): at 4× a drag stopped at the zoomed
  // view's edge, so page 2 was out of reach, and the counter never moved.
  it("drags a zoomed page on into the next one and counts the page in view", async () => {
    const { viewer } = await openViewer();
    await layOutPages(viewer);
    // 4× at the top of page 1.
    await pinch(4, 200, 0);
    expect(viewer.getByText("Factura · 1 de 2")).toBeOnTheScreen();

    // 2100 pt takes the zoomed view from its top edge to its bottom one; the
    // next 2000 pt scroll the pages 500 pt on (2000 ÷ 4).
    await drag(-2100);
    expect(transformValue(viewer, "translateY")).toBe(-1050);
    expect(viewer.getByText("Factura · 1 de 2")).toBeOnTheScreen();
    await drag(-2000);

    expect(transformValue(viewer, "translateY")).toBe(-1050);
    expect(viewer.getByText("Factura · 2 de 2")).toBeOnTheScreen();

    // And back up, past the top edge, to page 1.
    await drag(4100);
    expect(transformValue(viewer, "translateY")).toBe(1050);
    expect(viewer.getByText("Factura · 1 de 2")).toBeOnTheScreen();
  });

  // Final round 2, finding 5: the counter follows the page that fills most
  // of the view, not the one a third of the way down it.
  it("counts the page that fills most of the view", async () => {
    const { viewer } = await openViewer();
    await layOutPages(viewer);
    const scrollTo = (y: number) =>
      fireEvent.scroll(viewer.getByTestId("pdf-invoice-pages"), {
        nativeEvent: { contentOffset: { x: 0, y }, layoutMeasurement: { height: 700, width: 400 } },
      });

    // 600–1300: 390 pt of page 1, 300 of page 2.
    await scrollTo(600);
    expect(viewer.getByText("Factura · 1 de 2")).toBeOnTheScreen();
    // 700–1400: 290 pt of page 1, 400 of page 2.
    await scrollTo(700);
    expect(viewer.getByText("Factura · 2 de 2")).toBeOnTheScreen();
  });

  // Independent review: a last page shorter than the view is counted once
  // the scroll reaches its end.
  it("counts a short last page at the end", async () => {
    const { viewer } = await openViewer();
    for (const [page, y, height] of [
      [1, 0, 990],
      [2, 1000, 300],
    ] as const) {
      await fireEvent(viewer.getByTestId(`pdf-invoice-page-${page}`), "layout", {
        nativeEvent: { layout: { height, width: 400, x: 0, y } },
      });
    }
    // 612–1312: 378 pt of page 1, all 300 of page 2, and the end reached.
    await fireEvent.scroll(viewer.getByTestId("pdf-invoice-pages"), {
      nativeEvent: {
        contentOffset: { x: 0, y: 612 },
        layoutMeasurement: { height: 700, width: 400 },
      },
    });
    expect(viewer.getByText("Factura · 2 de 2")).toBeOnTheScreen();
  });

  // Final round 2, finding 6: two quick swipes were taken for a double tap
  // and zoomed the page. A swipe travels far; the second tap of a real
  // double tap lands within a fingertip of the first (independent review:
  // 10 pt refused real double taps).
  it("takes no swipe for a double tap", async () => {
    await openViewer();

    expect(getByGestureTestId("pdf-invoice-double-tap").config).toMatchObject({ maxDist: 40 });
  });

  it("never scrolls the pages past their end", async () => {
    const { viewer } = await openViewer();
    await layOutPages(viewer);
    await pinch(4, 200, 0);

    await drag(-20000);
    // 1300 pt of scroll is all there is (2000 − 700): back up by 2100 pt of
    // drag and 400 of scroll (1600 ÷ 4) leaves 900, page 1.
    await drag(3700);

    expect(viewer.getByText("Factura · 1 de 2")).toBeOnTheScreen();
  });

  it("counts the page in view while scrolling at the page's size", async () => {
    const { viewer } = await openViewer();
    await layOutPages(viewer);

    await fireEvent.scroll(viewer.getByTestId("pdf-invoice-pages"), {
      nativeEvent: {
        contentOffset: { x: 0, y: 900 },
        layoutMeasurement: { height: 700, width: 400 },
      },
    });

    expect(viewer.getByText("Factura · 2 de 2")).toBeOnTheScreen();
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

  // Partial round of PR #458 (1.B): the zoomed offset was read as if at 1×,
  // so page 1 zoomed in read «2 de 2».
  it("counts the page in view while zoomed", async () => {
    jest.replaceProperty(Platform, "OS", "ios");
    const { viewer } = await openViewer();
    await layOutPages(viewer);
    const scroll = (y: number) =>
      fireEvent.scroll(viewer.getByTestId("pdf-invoice-pages"), {
        nativeEvent: {
          contentOffset: { x: 0, y },
          layoutMeasurement: { height: 700, width: 400 },
          zoomScale: 2,
        },
      });

    // At 2× an offset of 900 shows 450 to 800 of the pages: page 1.
    await scroll(900);
    expect(viewer.getByText("Factura · 1 de 2")).toBeOnTheScreen();

    // 2100 shows 1050 on: page 2.
    await scroll(2100);
    expect(viewer.getByText("Factura · 2 de 2")).toBeOnTheScreen();
  });
});
