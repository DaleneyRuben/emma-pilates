import { act, cleanup, fireEvent, render, waitFor } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";
import { Platform, ScrollView, StatusBar } from "react-native";
import { State } from "react-native-gesture-handler";
import { fireGestureHandler, getByGestureTestId } from "react-native-gesture-handler/jest-utils";

import App from "../../App";
import { createClientRuntime, jsonResponse, routeFetcher } from "../test-support";

jest.setTimeout(30_000);

const sources = (asset: string) =>
  [480, 960, 1440].map((width) => ({
    url: `/api/v1/promotion-images/${asset}/promotion_${width}/version-1`,
    mediaType: "image/webp",
    width,
    height: (width * 9) / 16,
  }));

const promotions = [
  {
    id: "promotion-1",
    headline: "Nueva sala de Reformer en Urubó",
    description: "Desde el lunes 5 abrimos la segunda sala.",
    image: { sources: sources("asset-1") },
  },
  {
    id: "promotion-2",
    headline: "Clases de Barre los sábados",
    description: "A las 9:00 en Centro, con Andrea.",
    image: { sources: sources("asset-2") },
  },
];

async function openViewer() {
  const fetcher = routeFetcher({
    "/api/v1/clients/current": () =>
      jsonResponse({
        id: "client-1",
        name: "Lucía Fernández",
        email: "lucia@example.com",
        phone: "+591 70011001",
        referralCode: "REF-LUCIA",
      }),
    "/api/v1/clients/current/subscription": () => jsonResponse({ status: "none" }),
    "/api/v1/promotions": () => jsonResponse(promotions),
  });
  const screen = await render(<App runtime={createClientRuntime(fetcher)} />);
  await waitFor(() => expect(screen.getByText("Promoción · 1 de 2")).toBeOnTheScreen(), {
    timeout: 10_000,
  });
  await fireEvent.press(screen.getByRole("button", { name: /^Promoción · 1 de 2: Nueva sala/ }));
  await waitFor(() => expect(screen.getByText("1 de 2")).toBeOnTheScreen());
  return screen;
}

type Screen = Awaited<ReturnType<typeof openViewer>>;

/** One finger from (x, y) to (x + dx, y + dy), lifted while still moving. */
async function drag(screen: Screen, dx: number, dy: number) {
  const body = screen.getByTestId("promotion-viewer-body");
  const at = (x: number, y: number, timestamp: number) => ({
    nativeEvent: { pageX: x, pageY: y, timestamp, touches: [{}] },
  });
  await fireEvent(body, "touchStart", at(300, 300, 0));
  await fireEvent(body, "touchMove", at(300 + dx / 2, 300 + dy / 2, 100));
  await fireEvent(body, "touchMove", at(300 + dx, 300 + dy, 200));
  await fireEvent(body, "touchEnd", at(300 + dx, 300 + dy, 210));
}

async function close(screen: Screen) {
  await fireEvent.press(screen.getByRole("button", { name: "Cerrar" }));
  await waitFor(() => expect(screen.queryByTestId("promotion-viewer-pages")).toBeNull());
}

// Follow-up 319 (C02v): the viewer's own gestures, its screen-reader steps and
// a broken large image; follow-up 320: the strip after a rotation.
describe("Client promotion viewer", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
    jest.restoreAllMocks();
  });

  // Testeo 2 (owner approved): the promotion pinched only on iOS and only
  // double-tapped on Android; both now share the image zoom of the other
  // viewers, and at 1× the swipe between promotions still turns the page.
  describe.each(["ios", "android"] as const)("the zoom on %s", (os) => {
    beforeEach(() => {
      jest.replaceProperty(Platform, "OS", os);
    });

    const zoomGesture = (kind: "pinch" | "double-tap") =>
      getByGestureTestId(`promotion-viewer-zoom-promotion-1-${kind}`);

    // Owner (PR #458): a pinch let go under 1.05× springs back with the copy.
    it("springs back with its copy from a pinch let go just above 1×", async () => {
      const screen = await openViewer();

      await act(() =>
        fireGestureHandler(zoomGesture("pinch"), [
          { state: State.BEGAN, scale: 1, focalX: 100, focalY: 100 },
          { state: State.ACTIVE, scale: 1, focalX: 100, focalY: 100 },
          { state: State.ACTIVE, scale: 1.03, focalX: 100, focalY: 100 },
          { state: State.END, scale: 1.03, focalX: 100, focalY: 100 },
        ]),
      );

      expect(screen.getAllByTestId("promotion-viewer-copy")).toHaveLength(1);
      await drag(screen, -300, 10);
      await waitFor(() => expect(screen.getByText("2 de 2")).toBeOnTheScreen());
      await close(screen);
    });

    it("pinches the promotion, hides its copy, and swipes again at 1×", async () => {
      const screen = await openViewer();

      await act(() =>
        fireGestureHandler(zoomGesture("pinch"), [
          { state: State.BEGAN, scale: 1, focalX: 100, focalY: 100 },
          { state: State.ACTIVE, scale: 1, focalX: 100, focalY: 100 },
          { state: State.ACTIVE, scale: 2.5, focalX: 100, focalY: 100 },
          { state: State.END, scale: 2.5, focalX: 100, focalY: 100 },
        ]),
      );
      // The shown page's copy hides while zoomed (the other page's is hidden from queries).
      expect(screen.queryAllByTestId("promotion-viewer-copy")).toHaveLength(0);

      const tap = [
        { state: State.BEGAN, x: 100, y: 100 },
        { state: State.ACTIVE, x: 100, y: 100 },
        { state: State.END, x: 100, y: 100 },
      ];
      await act(() => fireGestureHandler(zoomGesture("double-tap"), tap));
      expect(screen.getAllByTestId("promotion-viewer-copy")).toHaveLength(1);

      await drag(screen, -300, 10);
      await waitFor(() => expect(screen.getByText("2 de 2")).toBeOnTheScreen());
      await close(screen);
    });
  });

  it("turns the page on a sideways drag and closes on a drag down", async () => {
    const screen = await openViewer();

    await drag(screen, -300, 10);
    await waitFor(() => expect(screen.getByText("2 de 2")).toBeOnTheScreen());

    await drag(screen, 0, 200);
    await waitFor(() => expect(screen.queryByTestId("promotion-viewer-pages")).toBeNull());
  });

  it("shows light status bar content over the dark viewer, and not after closing", async () => {
    // A mounted StatusBar pushes its props on the stack; unmounting pops them.
    const push = jest.spyOn(StatusBar, "pushStackEntry");
    const pop = jest.spyOn(StatusBar, "popStackEntry");
    const screen = await openViewer();

    const index = push.mock.calls.findIndex(([props]) => props.barStyle === "light-content");
    expect(index).toBeGreaterThanOrEqual(0);
    const entry = push.mock.results[index]?.value;
    expect(pop).not.toHaveBeenCalledWith(entry);

    await close(screen);
    expect(pop).toHaveBeenCalledWith(entry);
  });

  it("stays on the page when the finger rests before a short drag lifts", async () => {
    const screen = await openViewer();
    const body = screen.getByTestId("promotion-viewer-body");
    const at = (x: number, timestamp: number) => ({
      nativeEvent: { pageX: x, pageY: 300, timestamp, touches: [{}] },
    });

    await fireEvent(body, "touchStart", at(300, 0));
    await fireEvent(body, "touchMove", at(260, 20));
    await fireEvent(body, "touchEnd", at(260, 600));

    expect(screen.getByText("1 de 2")).toBeOnTheScreen();
    await close(screen);
  });

  it("steps between promotions with a screen reader's adjust actions", async () => {
    const screen = await openViewer();
    const page = screen.getByRole("adjustable", { name: /^Nueva sala de Reformer/ });
    expect(page).toHaveAccessibilityValue({ text: "1 de 2" });

    await fireEvent(page, "accessibilityAction", { nativeEvent: { actionName: "increment" } });

    await waitFor(() => expect(screen.getByText("2 de 2")).toBeOnTheScreen());
    expect(screen.getByRole("adjustable", { name: /^Clases de Barre/ })).toBeOnTheScreen();
    await close(screen);
  });

  it("hides a promotion whose large image no longer exists", async () => {
    const screen = await openViewer();
    const [large] = screen.getAllByTestId("promotion-viewer-image");

    await fireEvent(large!, "error");

    // The viewer keeps the promotion that is left, and so does the strip.
    await waitFor(() => expect(screen.queryByText("Nueva sala de Reformer en Urubó")).toBeNull());
    expect(screen.getAllByTestId("promotion-viewer-page")).toHaveLength(1);
    await close(screen);
    expect(screen.getByText("Promoción")).toBeOnTheScreen();
  });

  it("puts the strip back on its card when the page size changes", async () => {
    const scrollTo = jest.spyOn(ScrollView.prototype, "scrollTo");
    const screen = await openViewer();
    await close(screen);
    const strip = screen.getByTestId("promotions-carousel");
    await fireEvent(strip, "momentumScrollEnd", {
      nativeEvent: { contentOffset: { x: 734, y: 0 } },
    });
    expect(screen.getByText("Promoción · 2 de 2")).toBeOnTheScreen();

    await fireEvent(screen.getByTestId("promotions"), "layout", {
      nativeEvent: { layout: { height: 120, width: 600, x: 0, y: 0 } },
    });

    // 750 pt window: a 600 pt column bleeds 75 pt, so card 2 sits at 675.
    expect(scrollTo).toHaveBeenLastCalledWith({ animated: false, x: 675 });
  });
});
