import { act, cleanup, fireEvent, waitFor } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";
import { DeviceEventEmitter, ScrollView } from "react-native";

import { jsonResponse, routeFetcher } from "../test-support";
import { daysOffList } from "./days-off-fixtures";
import { block, openAvailability, routes } from "./nutritionist-test-support";

jest.setTimeout(30_000);

const keyboardShown = () =>
  act(async () => {
    DeviceEventEmitter.emit("keyboardDidShow", {
      endCoordinates: { height: 300, screenX: 0, screenY: 500, width: 400 },
    });
  });

async function openRequest() {
  const screen = await openAvailability(
    routeFetcher(
      routes({
        "/api/v1/nutritionist/availability-blocks": () => jsonResponse([block()]),
        "/api/v1/nutritionist/days-off": () => jsonResponse(daysOffList([])),
      }),
    ),
  );
  await fireEvent.press(
    await waitFor(() => screen.getByRole("button", { name: "Pedir días libres" })),
  );
  await waitFor(() => expect(screen.getByLabelText("Motivo")).toBeOnTheScreen());
  return screen;
}

// Retest OBS21: typing the reason hid «Pedir días libres» under the keyboard,
// and nothing put the keyboard away (as the fault report's BUG2).
describe("Nutritionist days-off request with the keyboard up", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
    jest.restoreAllMocks();
  });

  it("puts the keyboard away when the form is dragged", async () => {
    const screen = await openRequest();

    expect(screen.getByTestId("days-off-form-scroll")).toHaveProp("keyboardDismissMode", "on-drag");
    expect(screen.getByTestId("days-off-form-scroll")).toHaveProp(
      "keyboardShouldPersistTaps",
      "handled",
    );
  });

  it("scrolls «Pedir días libres» above the keyboard only while she writes the reason", async () => {
    const scrollToEnd = jest
      .spyOn(ScrollView.prototype as { scrollToEnd: () => void }, "scrollToEnd")
      .mockImplementation(() => undefined);
    const screen = await openRequest();

    await keyboardShown();
    expect(scrollToEnd).not.toHaveBeenCalled();

    await fireEvent(screen.getByLabelText("Motivo"), "focus");
    await keyboardShown();
    expect(scrollToEnd).toHaveBeenCalled();
  });
});
