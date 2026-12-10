import { act, cleanup, fireEvent, waitFor } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";
import { DeviceEventEmitter, ScrollView } from "react-native";

import { routeFetcher } from "../test-support";
import { openReport, routes, unit, unitType } from "./report-fault-fixtures";

jest.setTimeout(60_000);

const keyboardShown = () =>
  act(async () => {
    DeviceEventEmitter.emit("keyboardDidShow", {
      endCoordinates: { height: 300, screenX: 0, screenY: 500, width: 400 },
    });
  });

async function openForm() {
  const screen = await openReport(
    routeFetcher(routes([unitType("Reformer", [unit("Reformer", 3)])])),
  );
  await waitFor(() => expect(screen.getByTestId("report-fault-description")).toBeOnTheScreen());
  return screen;
}

// Tester BUG2: typing «¿Qué pasó?» hid «Enviar reporte» under the keyboard,
// and nothing put the keyboard away.
describe("Trainer fault report with the keyboard up", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
    jest.restoreAllMocks();
  });

  it("puts the keyboard away when the form is dragged", async () => {
    const screen = await openForm();

    expect(screen.getByTestId("report-fault-scroll")).toHaveProp("keyboardDismissMode", "on-drag");
    expect(screen.getByTestId("report-fault-scroll")).toHaveProp(
      "keyboardShouldPersistTaps",
      "handled",
    );
  });

  it("scrolls «Enviar reporte» above the keyboard while she writes what happened", async () => {
    const scrollToEnd = jest
      .spyOn(ScrollView.prototype as { scrollToEnd: () => void }, "scrollToEnd")
      .mockImplementation(() => undefined);
    const screen = await openForm();

    await fireEvent(screen.getByTestId("report-fault-description"), "focus");
    await keyboardShown();

    expect(scrollToEnd).toHaveBeenCalled();
  });

  it("leaves the scroll alone while no field is being written", async () => {
    const scrollToEnd = jest
      .spyOn(ScrollView.prototype as { scrollToEnd: () => void }, "scrollToEnd")
      .mockImplementation(() => undefined);
    await openForm();

    await keyboardShown();

    expect(scrollToEnd).not.toHaveBeenCalled();
  });
});
