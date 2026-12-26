import { cleanup, render, waitFor, within } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";

import App from "../../App";
import { createStaffRuntime, jsonResponse, routeFetcher } from "../test-support";

jest.setTimeout(20_000);

const administrator = {
  id: "staff-2",
  name: "Ana Méndez",
  email: "ana@example.com",
  phone: null,
  role: "administrator",
  branches: [],
};

async function openPayments(pending: unknown[]) {
  const screen = await render(
    <App
      runtime={createStaffRuntime(
        routeFetcher({
          "/api/v1/staff-members/current": () => jsonResponse(administrator),
          "/api/v1/staff/invoices": () => jsonResponse({ items: [] }),
          "/api/v1/notifications/unread-count": () => jsonResponse({ unread: 0 }),
          "/api/v1/administrator/payments/pending": () => jsonResponse(pending),
        }),
        "administrator",
      )}
    />,
  );
  await waitFor(() => expect(screen.getByTestId("cash-close-entry")).toBeOnTheScreen(), {
    timeout: 10_000,
  });
  return screen;
}

describe("Pagos pendientes, one line a day (FIX-083, Ronda 2 pick A)", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  it("says no payment waits in one small card instead of the big empty state", async () => {
    const screen = await openPayments([]);

    // 8D: something else still waits (the cash is open), so it is not «Todo al día».
    const card = screen.getByTestId("administrator-home-all-clear");
    expect(card).toHaveProp("accessible", true);
    expect(screen.queryByText("Todo al día")).toBeNull();
    expect(within(card).getByText("No hay pagos por confirmar")).toBeOnTheScreen();
    expect(screen.queryByText("Ver el horario")).toBeNull();
    expect(screen.queryByTestId("state-screen-disc")).toBeNull();
  });

  it("draws its tiles without icon discs", async () => {
    const screen = await openPayments([]);

    expect(screen.queryByTestId("icon-row-disc")).toBeNull();
    expect(screen.getByRole("button", { name: "Facturas, Al día" })).toBeOnTheScreen();
    // Board E-D01 (audit E19): Sueldos the bill, Caja de hoy the coins, Fallas the wrench.
    for (const [tile, glyph] of [
      ["administrator-home-salaries", "glyph-money"],
      ["cash-close-entry", "glyph-coins"],
    ]) {
      expect(
        within(screen.getByTestId(tile!)).getByTestId(glyph!, { includeHiddenElements: true }),
      ).toBeOnTheScreen();
    }
    expect(screen.getByTestId("glyph-tool", { includeHiddenElements: true })).toBeOnTheScreen();
  });
});
