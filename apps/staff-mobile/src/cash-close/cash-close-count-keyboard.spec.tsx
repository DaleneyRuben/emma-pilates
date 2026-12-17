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
  blindCount: false,
};

const keyboardShown = () =>
  act(async () => {
    DeviceEventEmitter.emit("keyboardDidShow", {
      endCoordinates: { height: 300, screenX: 0, screenY: 500, width: 400 },
    });
  });

async function openCashClose() {
  const screen = await openClientSearch({
    ...assistantRoutes(),
    "/api/v1/cash-closes/today?branchId=branch-centro": () => jsonResponse(today),
  });
  await fireEvent.press(screen.getByTestId("tab-cash"));
  await waitFor(() => expect(screen.getByTestId("cash-close-counted")).toBeOnTheScreen());
  return screen;
}

describe("Cerrar caja's count with the keyboard up", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
    jest.restoreAllMocks();
  });

  // Review of PR 455: once she has counted, the expected cash and the
  // difference appear under the count; scrolling to the end would push the
  // count she is typing behind the band, so only the note reveals the end.
  it("keeps the count in view while she types it on a count that is not blind", async () => {
    const scrollToEnd = jest
      .spyOn(ScrollView.prototype as { scrollToEnd: () => void }, "scrollToEnd")
      .mockImplementation(() => undefined);
    const screen = await openCashClose();

    await fireEvent(screen.getByTestId("cash-close-counted"), "focus");
    await keyboardShown();
    await fireEvent.changeText(screen.getByTestId("cash-close-counted"), "510");

    expect(scrollToEnd).not.toHaveBeenCalled();
  });
});
