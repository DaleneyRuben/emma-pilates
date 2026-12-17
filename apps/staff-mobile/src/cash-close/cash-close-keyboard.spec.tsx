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

const keyboardShown = () =>
  act(async () => {
    DeviceEventEmitter.emit("keyboardDidShow", {
      endCoordinates: { height: 300, screenX: 0, screenY: 500, width: 400 },
    });
  });

async function openCashClose(day: object = today) {
  const screen = await openClientSearch({
    ...assistantRoutes(),
    "/api/v1/cash-closes/today?branchId=branch-centro": () => jsonResponse(day),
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

    await fireEvent(screen.getByTestId("cash-close-counted"), "focus");
    await keyboardShown();

    expect(scrollToEnd).toHaveBeenCalled();
  });

  // Review of PR 455: once she has counted, the expected cash and the
  // difference appear under the count; scrolling to the end would push the
  // count she is typing behind the band, so only the note reveals the end.
  it("keeps the count in view while she types it on a count that is not blind", async () => {
    const scrollToEnd = jest
      .spyOn(ScrollView.prototype as { scrollToEnd: () => void }, "scrollToEnd")
      .mockImplementation(() => undefined);
    const screen = await openCashClose({ ...today, blindCount: false });

    await fireEvent(screen.getByTestId("cash-close-counted"), "focus");
    await keyboardShown();
    await fireEvent.changeText(screen.getByTestId("cash-close-counted"), "510");

    expect(scrollToEnd).not.toHaveBeenCalled();
  });
});
