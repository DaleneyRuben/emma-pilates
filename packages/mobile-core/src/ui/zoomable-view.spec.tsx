import { act, fireEvent, render, waitFor } from "@testing-library/react-native";
import { Platform, View } from "react-native";
import { State } from "react-native-gesture-handler";
import { fireGestureHandler, getByGestureTestId } from "react-native-gesture-handler/jest-utils";
import { getAnimatedStyle } from "react-native-reanimated";

import { ZoomableView } from "./zoomable-view";

const transformValue = (screen: Awaited<ReturnType<typeof render>>, key: string) =>
  (
    getAnimatedStyle(screen.getByTestId("photo-zoom-content"))
      .transform as unknown as readonly Record<string, number>[]
  ).find((part) => key in part)?.[key];

async function renderZoom(
  onZoomChange = jest.fn(),
  content: { contentHeight?: number; contentWidth?: number } = {},
) {
  const screen = await render(
    <ZoomableView {...content} onZoomChange={onZoomChange} testID="photo-zoom">
      <View testID="photo" />
    </ZoomableView>,
  );
  // Settled first: the gestures attach a tick after rendering, and a gesture
  // fired before then reached the previous spec's handler.
  await act(() => new Promise((resolve) => setTimeout(resolve, 0)));
  // A 300 × 400 pt view.
  await fireEvent(screen.getByTestId("photo-zoom"), "layout", {
    nativeEvent: { layout: { height: 400, width: 300, x: 0, y: 0 } },
  });
  return { onZoomChange, screen };
}

const growTo = (screen: Awaited<ReturnType<typeof render>>, height: number) =>
  fireEvent(screen.getByTestId("photo-zoom"), "layout", {
    nativeEvent: { layout: { height, width: 300, x: 0, y: 0 } },
  });

const pinch = (scale: number, focalX = 150, focalY = 200) =>
  act(() =>
    fireGestureHandler(getByGestureTestId("photo-zoom-pinch"), [
      { state: State.BEGAN, scale: 1, focalX, focalY },
      { state: State.ACTIVE, scale: 1, focalX, focalY },
      { state: State.ACTIVE, scale, focalX, focalY },
      { state: State.END, scale, focalX, focalY },
    ]),
  );

const doubleTap = (x = 150, y = 200) =>
  act(() =>
    fireGestureHandler(getByGestureTestId("photo-zoom-double-tap"), [
      { state: State.BEGAN, x, y },
      { state: State.ACTIVE, x, y },
      { state: State.END, x, y },
    ]),
  );

const drag = (translationX: number, translationY: number) =>
  act(() =>
    fireGestureHandler(getByGestureTestId("photo-zoom-pan"), [
      { state: State.BEGAN, translationX: 0, translationY: 0 },
      { state: State.ACTIVE, translationX: 0, translationY: 0 },
      { state: State.ACTIVE, translationX, translationY },
      { state: State.END, translationX, translationY },
    ]),
  );

// The image zoom owner-approved for both apps (Testeo 2): one gesture-handler
// zoom, the same on iOS and Android, built on the PDF viewer's tested core.
describe.each(["ios", "android"] as const)("the image zoom on %s", (os) => {
  beforeEach(() => {
    jest.replaceProperty(Platform, "OS", os);
  });

  afterEach(() => jest.restoreAllMocks());

  it("zooms with a pinch around the fingers, up to four times", async () => {
    const { screen } = await renderZoom();

    // 50 pt right of the centre, to 2×: that point stays under the fingers.
    await pinch(2, 200, 200);
    expect(transformValue(screen, "scale")).toBe(2);
    expect(transformValue(screen, "translateX")).toBe(-50);

    await pinch(5);
    expect(transformValue(screen, "scale")).toBe(4);
  });

  it("zooms in with a double tap and back to 1× with another", async () => {
    const { onZoomChange, screen } = await renderZoom();

    await doubleTap();
    expect(transformValue(screen, "scale")).toBe(2);
    expect(onZoomChange).toHaveBeenLastCalledWith(true);

    await doubleTap();
    expect(transformValue(screen, "scale")).toBe(1);
    expect(transformValue(screen, "translateX")).toBe(0);
    expect(onZoomChange).toHaveBeenLastCalledWith(false);
  });

  // Owner (PR #458): a pinch let go just above 1× springs back to 1×, as
  // the promotion's old zoom did, so its copy and swipe come back.
  it("springs back to 1× from a pinch let go under 1.05×", async () => {
    const { onZoomChange, screen } = await renderZoom();

    await pinch(1.03, 200, 200);

    await waitFor(() => expect(transformValue(screen, "scale")).toBe(1));
    expect(transformValue(screen, "translateX")).toBe(0);
    expect(onZoomChange).not.toHaveBeenCalledWith(true);
    expect(getByGestureTestId("photo-zoom-pan").config).toMatchObject({ enabled: false });
  });

  it("stays zoomed from a pinch let go at 1.05× or more", async () => {
    const { onZoomChange, screen } = await renderZoom();

    await pinch(1.05, 150, 200);

    expect(transformValue(screen, "scale")).toBe(1.05);
    expect(onZoomChange).toHaveBeenLastCalledWith(true);
  });

  it("takes no swipe for a double tap", async () => {
    await renderZoom();

    expect(getByGestureTestId("photo-zoom-double-tap").config).toMatchObject({ maxDist: 40 });
  });

  it("pans a zoomed image with one finger, only as far as its edges", async () => {
    const { screen } = await renderZoom();
    await doubleTap();

    // At 2× a 300 × 400 view hides 150 pt past each side, 200 past top and bottom.
    await drag(500, -90);
    expect(transformValue(screen, "translateX")).toBe(150);
    expect(transformValue(screen, "translateY")).toBe(-90);
    await drag(-900, -900);
    expect(transformValue(screen, "translateX")).toBe(-150);
    expect(transformValue(screen, "translateY")).toBe(-200);
  });

  // UI audit, CLI-068: the promotion grows into the viewer's whole body, and
  // its picture, shorter than that, still stops at its own edges.
  it("pans content shorter than its view only as far as the content's edges", async () => {
    const { screen } = await renderZoom(jest.fn(), { contentHeight: 300, contentWidth: 250 });
    await doubleTap();

    // At 2× the 250 × 300 picture hides 100 pt past each side of a 300 × 400 view.
    await drag(500, 500);
    expect(transformValue(screen, "translateX")).toBe(100);
    expect(transformValue(screen, "translateY")).toBe(100);
  });

  // UI audit: an enlarged promotion's view grows, and the picture jumped at the first drag.
  it("keeps to its new edges when the view grows under the zoom", async () => {
    const { screen } = await renderZoom(jest.fn(), { contentHeight: 400 });
    await doubleTap(150, 10);
    expect(transformValue(screen, "translateY")).toBeGreaterThan(100);

    await growTo(screen, 800);
    await waitFor(() => expect(transformValue(screen, "translateY")).toBeCloseTo(0));
  });

  // A promotion on a tablet held sideways: the view widens once it is zoomed.
  it("keeps the point she tapped where the view widens under the zoom", async () => {
    const { screen } = await renderZoom(jest.fn(), { contentWidth: 300 });
    await doubleTap(10, 200);
    expect(transformValue(screen, "translateX")).toBe(140);

    await fireEvent(screen.getByTestId("photo-zoom"), "layout", {
      nativeEvent: { layout: { height: 400, width: 360, x: 0, y: 0 } },
    });
    await waitFor(() => expect(transformValue(screen, "translateX")).toBe(120));
  });

  // At rest one finger belongs to what is under the image: the promotion
  // carousel's swipe, a scroll.
  it("leaves one finger alone at 1×", async () => {
    await renderZoom();

    expect(getByGestureTestId("photo-zoom-pan").config).toMatchObject({ enabled: false });
  });
});
