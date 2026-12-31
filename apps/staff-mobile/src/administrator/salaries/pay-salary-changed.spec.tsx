import { clearMobileQueryCache } from "@pilates/mobile-core";
import { act, cleanup, fireEvent, render, waitFor } from "@testing-library/react-native";

import App from "../../../App";
import { createStaffRuntime, jsonResponse, routeFetcher } from "../../test-support";
import { homeRoutes, sofia, staffPay, staffPayPath } from "./salaries-test-support";

jest.setTimeout(20_000);

jest.mock("../../assistant/load-receipt-upload", () => ({
  loadReceiptUpload: async () => ({
    chooseTransferReceipt: async () => ({ imageAssetId: "asset-receipt" }),
  }),
}));

// V03-04: a sale voided or an evaluation corrected moved the salary while
// the Administrator had it open.
describe("Pagar un sueldo that changed meanwhile", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  const attachAndPay = async (screen: Awaited<ReturnType<typeof render>>) => {
    await fireEvent.press(
      await screen.findByTestId("administrator-home-salaries", {}, { timeout: 10_000 }),
    );
    await fireEvent.press(
      await screen.findByRole("button", { name: "Pagar a Sofía Mercado, Bs 450" }),
    );
    await act(async () => {
      await fireEvent.press(await screen.findByRole("button", { name: "Comprobante, Adjuntar" }));
    });
    await screen.findByRole("button", { name: "Comprobante, Adjunto" });
    await fireEvent.press(screen.getByRole("button", { name: "Marcar como pagado" }));
  };

  // Its only sale was voided: the draft is withdrawn when it is paid.
  it("says the salary is not to pay any more once nothing is left", async () => {
    let rows = [sofia];
    const runtime = createStaffRuntime(
      routeFetcher(
        homeRoutes({
          [staffPayPath]: () => jsonResponse(staffPay(rows)),
          "POST /api/v1/administrator/pay-statements/statement-sofia/approve": () => {
            rows = [];
            return jsonResponse({ code: "pay_statement_not_found" }, 404);
          },
        }),
      ),
      "administrator",
    );
    const screen = await render(<App runtime={runtime} />);
    await attachAndPay(screen);

    expect(await screen.findByText("Este sueldo no está por pagar")).toBeOnTheScreen();
    expect(screen.queryByText(/^No pudimos/)).toBeNull();
  });

  it("saves nothing, shows the new amount and says which it was", async () => {
    let row = sofia;
    const bodies: unknown[] = [];
    const runtime = createStaffRuntime(
      routeFetcher(
        homeRoutes({
          [staffPayPath]: () => jsonResponse(staffPay([row])),
          "POST /api/v1/administrator/pay-statements/statement-sofia/approve": (init) => {
            bodies.push(JSON.parse(String(init?.body)));
            row = { ...sofia, statement: { ...sofia.statement, totalCentavos: 40_000 } };
            return jsonResponse({ code: "pay_statement_total_changed" }, 409);
          },
        }),
      ),
      "administrator",
    );
    const screen = await render(<App runtime={runtime} />);
    await attachAndPay(screen);

    expect(
      await screen.findByText(
        "El monto cambió: antes era Bs 450. Si ya lo transferiste, ponlo en «Cambiar monto».",
      ),
    ).toBeOnTheScreen();
    await waitFor(() => expect(screen.getAllByText("Bs 400").length).toBeGreaterThan(0));
    expect(screen.queryByText(/^No pudimos/)).toBeNull();
    // Her receipt stays: she pays with one more tap.
    expect(screen.getByRole("button", { name: "Marcar como pagado" })).toBeEnabled();
    await fireEvent.press(screen.getByRole("button", { name: "Marcar como pagado" }));
    await waitFor(() => expect(bodies).toHaveLength(2));
    expect(bodies).toEqual([
      { receiptImageAssetId: "asset-receipt", expectedTotalCentavos: 45_000 },
      { receiptImageAssetId: "asset-receipt", expectedTotalCentavos: 40_000 },
    ]);
  });
});
