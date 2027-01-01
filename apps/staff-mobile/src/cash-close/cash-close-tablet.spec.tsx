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

// E-S05T, 10A: the count sits in the centred 520 pt column and the header
// keeps its edges.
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

  it("gives the header the edges of the centred column", async () => {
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
    expect(within(header!).getByTestId("root-header-content")).toHaveStyle({
      alignSelf: "center",
      maxWidth: 520,
    });
  });

  // E-S07T: the closed day in S07's words, centred at 520, with no button.
  it("shows the closed day in the centred column", async () => {
    const screen = await openClientSearch({
      ...assistantRoutes(),
      "/api/v1/cash-closes/today?branchId=branch-centro": () =>
        jsonResponse({
          ...today,
          close: {
            id: "close-1",
            branchId: "branch-centro",
            businessDate: "2026-10-23",
            expectedCentavos: 52_000,
            cashPaymentCount: 3,
            countedCentavos: 51_000,
            differenceCentavos: -1_000,
            note: "Faltó cambio",
            closedAt: "2026-10-23T23:05:00.000Z",
            closedByName: "Camila Rojas",
          },
        }),
    });
    await fireEvent.press(screen.getByTestId("tab-cash"));

    const [hero] = await screen.findAllByLabelText("Faltan Bs 10");
    expect(insideCenteredColumn(hero)).toBe(true);
    expect(screen.getByText("Contaste")).toBeOnTheScreen();
    expect(screen.queryByTestId("cash-close-done")).toBeNull();
  });
});
