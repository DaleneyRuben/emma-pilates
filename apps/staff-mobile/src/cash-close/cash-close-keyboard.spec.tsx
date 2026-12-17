import { act, cleanup, fireEvent, waitFor } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";
import { DeviceEventEmitter, KeyboardAvoidingView, ScrollView } from "react-native";

import { assistantRoutes, openClientSearch } from "../assistant/assistant-fixtures";
import { jsonResponse } from "../test-support";

jest.setTimeout(20_000);

const today = {
  branchId: "branch-centro",
  businessDate: "2026-10-23",
  expectedCentavos: 52_000,
  cashPaymentCount: 3,
  close: null,
  blindCount: true,
};

const keyboardShown = (screenY = 500) =>
  act(async () => {
    DeviceEventEmitter.emit("keyboardDidShow", {
      endCoordinates: { height: 300, screenX: 0, screenY, width: 400 },
    });
  });

async function openCashClose() {
  const screen = await openClientSearch({
    ...assistantRoutes(),
    "/api/v1/cash-closes/today?branchId=branch-centro": () => jsonResponse(today),
  });
  await fireEvent.press(screen.getByTestId("tab-cash"));
  await waitFor(() => expect(screen.getByTestId("cash-close-note")).toBeOnTheScreen());
  return screen;
}

// AFT-018 (owner, 2026-12-16): on phones the keyboard hid «Cerrar caja» and
// half the hint under «Nota» while she typed.
describe("Cerrar caja with the keyboard up", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
    jest.restoreAllMocks();
  });

  it("puts the keyboard away when the form is dragged", async () => {
    const screen = await openCashClose();

    expect(screen.getByTestId("cash-close-scroll")).toHaveProp("keyboardDismissMode", "on-drag");
  });

  it("measures the keyboard from under the band", async () => {
    const offsets: unknown[] = [];
    const render = KeyboardAvoidingView.prototype.render;
    jest.spyOn(KeyboardAvoidingView.prototype, "render").mockImplementation(function (
      this: KeyboardAvoidingView,
    ) {
      if (this.props.testID === "cash-close") offsets.push(this.props.keyboardVerticalOffset);
      return render.call(this);
    });
    const screen = await openCashClose();

    await fireEvent(screen.getByTestId("cash-close-band"), "layout", {
      nativeEvent: { layout: { height: 96, width: 390, x: 0, y: 47 } },
    });

    expect(offsets.at(-1)).toBe(143);
  });

  it("scrolls «Cerrar caja» above the keyboard only while she types the note", async () => {
    const scrollToEnd = jest
      .spyOn(ScrollView.prototype as { scrollToEnd: () => void }, "scrollToEnd")
      .mockImplementation(() => undefined);
    const screen = await openCashClose();

    await keyboardShown();
    expect(scrollToEnd).not.toHaveBeenCalled();

    await fireEvent(screen.getByTestId("cash-close-note"), "focus");
    await keyboardShown();
    expect(scrollToEnd).toHaveBeenCalled();
  });

  it("scrolls «Cerrar caja» above the keyboard while she types the count", async () => {
    const scrollToEnd = jest
      .spyOn(ScrollView.prototype as { scrollToEnd: () => void }, "scrollToEnd")
      .mockImplementation(() => undefined);
    const screen = await openCashClose();

    // A phone: from the count to «Cerrar caja» fits above the keyboard.
    await fireEvent(screen.getByTestId("cash-close-band"), "layout", {
      nativeEvent: { layout: { height: 96, width: 390, x: 0, y: 47 } },
    });
    await fireEvent(screen.getByTestId("cash-close-count"), "layout", {
      nativeEvent: { layout: { height: 132, width: 358, x: 16, y: 12 } },
    });
    await fireEvent(screen.getByTestId("cash-close-actions"), "layout", {
      nativeEvent: { layout: { height: 60, width: 358, x: 16, y: 260 } },
    });
    await fireEvent(screen.getByTestId("cash-close-counted"), "focus");
    await keyboardShown(800);

    expect(scrollToEnd).toHaveBeenCalled();
  });
});
