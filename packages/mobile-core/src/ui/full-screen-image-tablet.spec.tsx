import { act, fireEvent, render } from "@testing-library/react-native";
import type { ComponentProps } from "react";
import { Dimensions, StyleSheet } from "react-native";
import { State } from "react-native-gesture-handler";
import { fireGestureHandler, getByGestureTestId } from "react-native-gesture-handler/jest-utils";
import { getAnimatedStyle } from "react-native-reanimated";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { FullScreenImage } from "./full-screen-image";
import { Text } from "./text";

const laidOut = (height: number, width: number) => ({
  nativeEvent: { layout: { height, width, x: 0, y: 0 } },
});

const open = async (
  page: { height: number; width: number },
  props: Partial<ComponentProps<typeof FullScreenImage>> = {},
) => {
  jest
    .spyOn(Dimensions, "get")
    .mockReturnValue({ fontScale: 1, height: page.height + 120, scale: 2, width: page.width });
  const screen = await render(
    <SafeAreaProvider
      initialMetrics={{
        frame: { ...page, x: 0, y: 0 },
        insets: { bottom: 20, left: 0, right: 0, top: 24 },
      }}
    >
      <FullScreenImage
        label="Imagen"
        onClose={jest.fn()}
        title="Comprobante"
        tone="light"
        uri="file:///receipt.jpg"
        visible
        {...props}
      />
    </SafeAreaProvider>,
  );
  await fireEvent(
    screen.getByTestId("full-screen-image-scroll"),
    "layout",
    laidOut(page.height, page.width),
  );
  return screen;
};

const upright = { height: 1085, width: 820 };
const sideways = { height: 725, width: 1180 };

// STB-011 (iPad photos of PR #489): the enlarged picture took a third of the
// screen, between two pink sides. It takes the room under the title now.
describe("FullScreenImage on a tablet", () => {
  afterEach(() => jest.restoreAllMocks());

  it.each([
    { found: "upright", height: 1051, page: upright, size: [708, 1000], width: 744 },
    { found: "sideways", height: 691, page: sideways, size: [708, 1000], width: 489 },
    { found: "upright, a wide photo", height: 524, page: upright, size: [1500, 1000], width: 786 },
  ])("fills the page with the picture, no ground beside it ($found)", async (row) => {
    const screen = await open(row.page);
    const [width, height] = row.size;
    await fireEvent(screen.getByLabelText("Imagen"), "load", {
      nativeEvent: { source: { height, width } },
    });

    const frame = StyleSheet.flatten(screen.getByTestId("full-screen-image-frame").props.style);
    // Its two lines stand around the picture.
    expect(Math.floor(Number(frame.height) - 2)).toBe(row.height);
    expect(Math.floor(Number(frame.width) - 2)).toBe(row.width);
    expect(frame.maxWidth).toBe("100%");
  });

  it("keeps a phone's frame", async () => {
    const screen = await open({ height: 660, width: 390 });

    expect(screen.getByTestId("full-screen-image-frame")).toHaveStyle({
      height: 420,
      maxWidth: 480,
      width: "100%",
    });
  });

  it("gives her receipt the room under its title and note (C10v)", async () => {
    const screen = await open(
      { height: 960, width: 820 },
      {
        aspectRatio: 0.708,
        centred: true,
        framed: true,
        note: "Revisa el monto.",
        onRatio: jest.fn(),
      },
    );
    await fireEvent(screen.getByText("Comprobante"), "layout", laidOut(38, 772));
    await fireEvent(screen.getByText("Revisa el monto."), "layout", laidOut(48, 300));

    const image = StyleSheet.flatten(screen.getByLabelText("Imagen").props.style);
    expect(Math.floor(Number(image.width))).toBe(586);
  });

  // A receipt as long as two phones, on a tablet held sideways: 150 wide, it could not be read.
  it("scrolls a very long receipt at its phone's width", async () => {
    const screen = await open(sideways, {
      aspectRatio: 0.25,
      centred: true,
      framed: true,
      note: "Revisa el monto.",
      onRatio: jest.fn(),
    });
    await fireEvent(screen.getByText("Comprobante"), "layout", laidOut(38, 1132));
    await fireEvent(screen.getByText("Revisa el monto."), "layout", laidOut(48, 300));

    expect(screen.getByLabelText("Imagen")).toHaveStyle({ width: 236 });
  });

  it("stops a zoomed receipt at its own sides", async () => {
    const screen = await open(sideways);
    await fireEvent(screen.getByLabelText("Imagen"), "load", {
      nativeEvent: { source: { height: 1000, width: 708 } },
    });
    await act(() => new Promise((resolve) => setTimeout(resolve, 0)));
    await fireEvent(
      screen.getByTestId("full-screen-image-zoom"),
      "layout",
      laidOut(sideways.height, sideways.width),
    );
    await act(() =>
      fireGestureHandler(getByGestureTestId("full-screen-image-zoom-double-tap"), [
        { state: State.BEGAN, x: 100, y: 300 },
        { state: State.ACTIVE, x: 100, y: 300 },
        { state: State.END, x: 100, y: 300 },
      ]),
    );

    const parts = getAnimatedStyle(screen.getByTestId("full-screen-image-zoom-content"))
      .transform as unknown as readonly Record<string, number>[];
    const scale = parts.find((part) => "scale" in part)!.scale!;
    const x = parts.find((part) => "translateX" in part)!.translateX!;
    expect(scale).toBeGreaterThan(1);
    // The picture, 489 wide, reaches both sides of the page.
    expect(Math.abs(x)).toBeLessThanOrEqual(Math.max(0, (489.3 * scale - 1180) / 2) + 1);
  });

  // A QR keeps its size (2027-01-01): it has no small print to read.
  it.each([
    { found: "upright", page: upright },
    { found: "sideways", page: sideways },
  ])("keeps both QRs at their size ($found)", async ({ page }) => {
    const staff = await open(page, { framed: true, note: "Subido el sáb 21 nov" });
    await fireEvent(staff.getByText("Subido el sáb 21 nov"), "layout", laidOut(24, 300));
    expect(staff.getByTestId("full-screen-image-card")).toHaveStyle({ maxWidth: 480 });
    expect(staff.getByLabelText("Imagen")).toHaveStyle({ width: "100%" });
    await staff.unmount();

    const client = await open(page, {
      centred: true,
      framed: true,
      lead: <Text variant="cifra">Bs 663</Text>,
    });
    await fireEvent(client.getByText("Comprobante"), "layout", laidOut(26, 1132));
    // 320 with 20 at each side: 280.
    expect(client.getByTestId("full-screen-image-card")).toHaveStyle({
      maxWidth: 320,
      padding: 20,
    });
    expect(client.getByLabelText("Imagen")).toHaveStyle({ width: "100%" });
  });
});
