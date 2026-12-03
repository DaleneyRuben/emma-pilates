import { cleanup, fireEvent, render, waitFor, within } from "@testing-library/react-native";
import { boliviaCivilDate, clearMobileQueryCache } from "@pilates/mobile-core";

import App from "../../App";
import { createStaffRuntime, jsonResponse, routeFetcher, openToConfirm } from "../test-support";

jest.setTimeout(20_000);

const hour = 60 * 60_000;
const yesterdayAt1940 = `${boliviaCivilDate(new Date(Date.now() - 24 * hour))}T23:40:00.000Z`;

const carla = {
  id: "payment-1",
  clientName: "Carla Mendoza",
  planName: "Paquete de 8 clases",
  amountDueCentavos: 56_000,
  submittedAt: yesterdayAt1940,
  receiptAvailable: true,
};

const review = {
  id: carla.id,
  method: "transfer",
  state: "pending",
  planId: "plan-1",
  planName: carla.planName,
  durationMonths: 1,
  classAllowance: 8,
  planPriceCentavos: carla.amountDueCentavos,
  creditAppliedCentavos: 0,
  amountDueCentavos: carla.amountDueCentavos,
  submittedAt: carla.submittedAt,
  decidedAt: null,
  rejectionReason: null,
  subscriptionId: null,
  clientName: carla.clientName,
  receipt: { imageAssetId: "asset-1", mediaType: "image/png" },
  receiptUrl: "/api/v1/administrator/payments/payment-1/receipt",
};

// E-D04d: while the receipt loads, a 120 rosa 200 bone holds its place in
// the Comprobante card, over «Cargando el comprobante…».
describe("Revisar pago while the receipt loads", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  it("draws the receipt's bone above the loading line", async () => {
    const screen = await render(
      <App
        runtime={createStaffRuntime(
          routeFetcher({
            "/api/v1/staff-members/current": () =>
              jsonResponse({
                id: "staff-2",
                name: "Paola Mendoza",
                email: "paola.mendoza@example.com",
                phone: null,
                role: "administrator",
                branches: [],
              }),
            "/api/v1/notifications/unread-count": () => jsonResponse({ unread: 0 }),
            "/api/v1/administrator/payments/pending": () => jsonResponse([carla]),
            "/api/v1/administrator/payments/payment-1": () => jsonResponse(review),
            "/api/v1/administrator/payments/payment-1/receipt": () =>
              new Promise<never>(() => {}) as unknown as Response,
          }),
          "administrator",
        )}
      />,
    );

    await openToConfirm(screen);
    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: "Revisar pago de Carla Mendoza" }),
      ).toBeOnTheScreen();
    });
    await fireEvent.press(screen.getByRole("button", { name: "Revisar pago de Carla Mendoza" }));

    const loading = await screen.findByLabelText("Cargando el comprobante");
    expect(within(loading).getByText("Cargando el comprobante…")).toBeOnTheScreen();
    expect(
      within(loading).getByTestId("receipt-bone", { includeHiddenElements: true }),
    ).toHaveStyle({ backgroundColor: "#E7CCBF", borderRadius: 14, height: 120, width: "100%" });
  });
});
