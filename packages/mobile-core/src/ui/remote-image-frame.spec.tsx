import { act, fireEvent, render } from "@testing-library/react-native";
import { AccessibilityInfo } from "react-native";

import { RemoteImageFrame } from "./remote-image-frame";

// Follow-up 325 (option A): the image's box has its final size from the first
// frame, a rosa 100 skeleton while it loads, the image once drawn, and
// «Reintentar» when it fails.
describe("RemoteImageFrame", () => {
  const props = {
    accessibilityLabel: "Vista previa de la factura",
    failureLabel: "No pudimos mostrar la factura.",
    height: 300,
    testID: "invoice-image",
  };

  afterEach(() => jest.restoreAllMocks());

  it("keeps its final size with the skeleton while the image is on its way", async () => {
    const screen = await render(<RemoteImageFrame {...props} onRetry={jest.fn()} uri={null} />);

    expect(screen.getByTestId("invoice-image")).toHaveStyle({ height: 300, width: "100%" });
    expect(screen.getByTestId("invoice-image-skeleton")).toHaveStyle({
      backgroundColor: "#F9E7DF",
    });
    expect(screen.queryByTestId("invoice-image-image")).toBeNull();
  });

  it("insets the skeleton inside the box", async () => {
    const screen = await render(
      <RemoteImageFrame {...props} inset={14} onRetry={jest.fn()} uri={null} />,
    );

    expect(screen.getByTestId("invoice-image-skeleton")).toHaveStyle({ margin: 14 });
  });

  it("shows the image and drops the skeleton once the image is drawn", async () => {
    const screen = await render(
      <RemoteImageFrame {...props} onRetry={jest.fn()} uri="data:image/png;base64,AA==" />,
    );
    expect(screen.getByTestId("invoice-image-skeleton")).toBeOnTheScreen();

    await act(async () => {
      fireEvent(screen.getByTestId("invoice-image-image"), "load");
    });

    expect(screen.queryByTestId("invoice-image-skeleton")).toBeNull();
    expect(screen.getByLabelText("Vista previa de la factura")).toBeOnTheScreen();
    expect(screen.getByTestId("invoice-image")).toHaveStyle({ height: 300 });
  });

  it("offers «Reintentar» when the image cannot be drawn, and asks again", async () => {
    const onRetry = jest.fn();
    const screen = await render(
      <RemoteImageFrame {...props} onRetry={onRetry} uri="data:image/png;base64,AA==" />,
    );

    await act(async () => {
      fireEvent(screen.getByTestId("invoice-image-image"), "error");
    });
    expect(screen.getByText("No pudimos mostrar la factura.")).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("button", { name: "Reintentar" }));

    expect(onRetry).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId("invoice-image-skeleton")).toBeOnTheScreen();
  });

  it("offers «Reintentar» when fetching the image failed", async () => {
    const onRetry = jest.fn();
    const screen = await render(
      <RemoteImageFrame {...props} failed onRetry={onRetry} uri={undefined} />,
    );

    await fireEvent.press(screen.getByRole("button", { name: "Reintentar" }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it("sweeps a light across the skeleton", async () => {
    jest.spyOn(AccessibilityInfo, "isReduceMotionEnabled").mockResolvedValue(false);
    const screen = await render(<RemoteImageFrame {...props} onRetry={jest.fn()} uri={null} />);

    await act(async () => undefined);
    expect(screen.getByTestId("invoice-image-skeleton").children).toHaveLength(1);
  });

  it("sweeps no light across the skeleton with Reduce Motion", async () => {
    jest.spyOn(AccessibilityInfo, "isReduceMotionEnabled").mockResolvedValue(true);
    const screen = await render(<RemoteImageFrame {...props} onRetry={jest.fn()} uri={null} />);

    await act(async () => undefined);
    expect(screen.getByTestId("invoice-image-skeleton").children).toHaveLength(0);
  });
});
