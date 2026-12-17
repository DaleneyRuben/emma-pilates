import { act, cleanup, fireEvent, waitFor } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";
import { DeviceEventEmitter, ScrollView } from "react-native";

import { assistantRoutes, openClientSearch } from "../assistant/assistant-fixtures";
import { jsonResponse } from "../test-support";

jest.setTimeout(20_000);

// Its own file: a form mounted by another keyboard spec would answer the
// keyboard event here too.
const today = {
  branchId: "branch-centro",
  businessDate: "2026-10-23",
  expectedCentavos: 52_000,
  cashPaymentCount: 3,
  close: null,
  blindCount: true,
};

async function openCashClose() {
  const screen = await openClientSearch({
    ...assistantRoutes(),
    "/api/v1/cash-closes/today?branchId=branch-centro": () => jsonResponse(today),
  });
  await fireEvent.press(screen.getByTestId("tab-cash"));
  await waitFor(() => expect(screen.getByTestId("cash-close-counted")).toBeOnTheScreen());
  return screen;
}

describe("Cerrar caja's blind count on a landscape iPad", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
    jest.restoreAllMocks();
  });

  // Tester (E-S05kTH): on a landscape iPad the keyboard leaves too little room
  // for the count and «Cerrar caja» together; scrolling to the end pushed the
  // count she was typing behind the band, so the count stays in view.
  it("keeps the count in view when it and «Cerrar caja» do not fit above the keyboard", async () => {
    const scrollToEnd = jest
      .spyOn(ScrollView.prototype as { scrollToEnd: () => void }, "scrollToEnd")
      .mockImplementation(() => undefined);
    const screen = await openCashClose();

    await fireEvent(screen.getByTestId("cash-close-band"), "layout", {
      nativeEvent: { layout: { height: 96, width: 1194, x: 0, y: 24 } },
    });
    await fireEvent(screen.getByTestId("cash-close-count"), "layout", {
      nativeEvent: { layout: { height: 132, width: 520, x: 16, y: 12 } },
    });
    await fireEvent(screen.getByTestId("cash-close-actions"), "layout", {
      nativeEvent: { layout: { height: 60, width: 520, x: 16, y: 260 } },
    });
    await fireEvent(screen.getByTestId("cash-close-counted"), "focus");
    await act(async () => {
      DeviceEventEmitter.emit("keyboardDidShow", {
        endCoordinates: { height: 420, screenX: 0, screenY: 414, width: 1194 },
      });
    });
    await fireEvent.changeText(screen.getByTestId("cash-close-counted"), "510");

    expect(scrollToEnd).not.toHaveBeenCalled();
    expect(screen.getByTestId("cash-close-counted")).toBeOnTheScreen();
  });
});
