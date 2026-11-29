import { cleanup, waitFor, within } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";

import { jsonResponse } from "../test-support";
import { approvedOctober, openMyPay, openStatement, pinPayDay } from "./staff-pay-test-support";

jest.setTimeout(20_000);

const paidLess = () =>
  jsonResponse([
    { id: "payment-october", amountCentavos: 30_000, paidOn: "2026-11-01", receiptUrl: null },
  ]);

// Review of staff payments: the Administrator may pay an amount other than
// the statement's total; Mis pagos says what she was paid.
describe("Mis pagos when the amount paid differs from the total", () => {
  pinPayDay();
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  it("shows the amount paid in «Historial»", async () => {
    const screen = await openMyPay({
      statements: () => jsonResponse([approvedOctober]),
      payments: paidLess,
    });

    const row = await waitFor(() => screen.getByTestId("pay-history-row"));
    expect(within(row).getByText("Bs 300")).toBeOnTheScreen();
    expect(within(row).queryByText("Bs 322")).toBeNull();
  });

  it("keeps the statement's total and says what she was paid", async () => {
    const screen = await openStatement("Liquidación de octubre 2026", {
      statements: () => jsonResponse([approvedOctober]),
      payments: paidLess,
    });

    const total = within(screen.getByTestId("pay-statement-total"));
    expect(total.getByText("Bs 322")).toBeOnTheScreen();
    expect(total.getByText("Aprobada · pagada el dom 1 nov · te pagamos Bs 300")).toBeOnTheScreen();
  });
});
