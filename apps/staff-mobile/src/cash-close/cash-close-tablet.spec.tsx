import { cleanup, fireEvent, waitFor, within } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";
import { Dimensions } from "react-native";

import { assistantRoutes, openClientSearch } from "../assistant/assistant-fixtures";
import { insideCenteredColumn, jsonResponse } from "../test-support";

jest.setTimeout(20_000);

const today = {
  branchId: "branch-centro",
  businessDate: "2026-10-23",
  expectedCentavos: 52_000,
  cashPaymentCount: 3,
  close: null,
};

// E-S05T: the header spans the screen at the 16 pt gutter; only the count sits
// in the centred 520 pt column.
describe("Cerrar caja on the Assistant's tablet", () => {
  beforeEach(() => {
    jest
      .spyOn(Dimensions, "get")
      .mockReturnValue({ width: 1024, height: 1366, scale: 2, fontScale: 1 });
  });

  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
    jest.restoreAllMocks();
  });

  it("keeps the header out of the centred column", async () => {
    const screen = await openClientSearch({
      ...assistantRoutes(),
      "/api/v1/cash-closes/today?branchId=branch-centro": () => jsonResponse(today),
    });
    await fireEvent.press(screen.getByTestId("tab-cash"));
    await waitFor(() => {
      expect(screen.getByText("¿Cuánto efectivo hay en la caja?")).toBeOnTheScreen();
    });

    const header = screen
      .getAllByTestId("root-header")
      .find((node) => within(node).queryAllByText("Cerrar caja").length > 0);
    expect(header).toBeDefined();
    expect(insideCenteredColumn(header!)).toBe(false);
  });
});
