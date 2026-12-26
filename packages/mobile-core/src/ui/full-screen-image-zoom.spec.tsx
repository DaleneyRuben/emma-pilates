import { act, fireEvent, render as renderScreen } from "@testing-library/react-native";
import { Platform, StyleSheet } from "react-native";
import { State } from "react-native-gesture-handler";
import { fireGestureHandler, getByGestureTestId } from "react-native-gesture-handler/jest-utils";
import { getAnimatedStyle } from "react-native-reanimated";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { FullScreenImage } from "./full-screen-image";

const metrics = {
  frame: { height: 874, width: 402, x: 0, y: 0 },
  insets: { bottom: 34, left: 0, right: 0, top: 62 },
};

const viewer = (visible: boolean, tone: "dark" | "light" = "dark") => (
  <SafeAreaProvider initialMetrics={metrics}>
    <FullScreenImage
      label="Comprobante ampliado"
      onClose={jest.fn()}
      tone={tone}
      uri="data:image/png;base64,AA=="
      visible={visible}
    />
  </SafeAreaProvider>
);

// The viewer settled and laid out, as on a device, before any gesture: the
// Modal attaches its gestures a tick after rendering, and a gesture fired
// before then reached the previous spec's handler.
const render = async (element: ReturnType<typeof viewer>) => {
  const screen = await renderScreen(element);
  await act(() => new Promise((resolve) => setTimeout(resolve, 0)));
  await fireEvent(screen.getByTestId("full-screen-image-zoom"), "layout", {
    nativeEvent: { layout: { height: 700, width: 400, x: 0, y: 0 } },
  });
  return screen;
};

const scaleOf = (screen: Awaited<ReturnType<typeof renderScreen>>) =>
  (
    getAnimatedStyle(screen.getByTestId("full-screen-image-zoom-content"))
      .transform as unknown as readonly Record<string, number>[]
  ).find((part) => "scale" in part)?.scale;

const doubleTap = () =>
  act(() =>
    fireGestureHandler(getByGestureTestId("full-screen-image-zoom-double-tap"), [
      { state: State.BEGAN, x: 100, y: 100 },
      { state: State.ACTIVE, x: 100, y: 100 },
      { state: State.END, x: 100, y: 100 },
    ]),
  );

// Testeo 2 (owner approved): the receipt, invoice and QR viewers zoomed only
// through iOS's ScrollView, so Android had no zoom and neither a double tap.
// Both now share the gesture-handler zoom.
describe.each(["ios", "android"] as const)("FullScreenImage's zoom on %s", (os) => {
  beforeEach(() => {
    jest.replaceProperty(Platform, "OS", os);
  });

  afterEach(() => jest.restoreAllMocks());

  it.each(["dark", "light"] as const)(
    "zooms the %s view with the shared zoom, not the scroll's own",
    async (tone) => {
      const screen = await render(viewer(true, tone));

      expect(screen.getByTestId("full-screen-image-scroll")).not.toHaveProp("maximumZoomScale");
      await doubleTap();
      expect(scaleOf(screen)).toBe(2);
      // Zoomed, one finger pans the image; the scroll holds still.
      expect(screen.getByTestId("full-screen-image-scroll")).toHaveProp("scrollEnabled", false);
      await doubleTap();
      expect(scaleOf(screen)).toBe(1);
      expect(screen.getByTestId("full-screen-image-scroll")).toHaveProp("scrollEnabled", true);
    },
  );

  it("opens again at 1×", async () => {
    const screen = await render(viewer(true));
    await doubleTap();
    expect(scaleOf(screen)).toBe(2);

    await screen.rerender(viewer(false));
    await screen.rerender(viewer(true));

    expect(scaleOf(screen)).toBe(1);
    // Independent review: the scroll came back locked by the last zoom.
    expect(screen.getByTestId("full-screen-image-scroll")).toHaveProp("scrollEnabled", true);
  });

  // Testeo 2 (tablet landscape): «width 100%, max 480 pt» on the image itself
  // took its height from the screen's width, so a 480 pt wide photo sat in a
  // box ~1160 pt tall, centred under «Cambiar». The 480 pt column is a frame
  // around it now, 420 high (E-D30), and the image shows whole inside it.
  it("keeps the light photo in a 480 pt wide frame, never as tall as the screen", async () => {
    const screen = await render(viewer(true, "light"));

    expect(
      StyleSheet.flatten(screen.getByTestId("full-screen-image-frame").props.style),
    ).toMatchObject({
      height: 420,
      maxWidth: 480,
      width: "100%",
    });
    const image = StyleSheet.flatten(screen.getByLabelText("Comprobante ampliado").props.style);
    expect(image).toMatchObject({ height: "100%", width: "100%" });
    expect(image.maxWidth).toBeUndefined();
  });

  // Testeo 2 (iPad): the viewer's Modal declared portrait only, so its first
  // open after a rotation could be laid out for the old orientation.
  it("follows the screen into landscape", async () => {
    const screen = await render(viewer(true));

    expect(screen.getByTestId("full-screen-image")).toHaveProp("supportedOrientations", [
      "portrait",
      "landscape",
    ]);
  });

  // Independent review: as the PDF pages, the scroll runs beside the pinch,
  // so a pinch whose first finger moves still zooms on Android.
  it("runs the scroll beside the pinch", async () => {
    await render(viewer(true, "light"));

    expect(getByGestureTestId("full-screen-image-zoom-scroll")).toBeDefined();
  });
});
