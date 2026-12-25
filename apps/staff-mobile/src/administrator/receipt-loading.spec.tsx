import { cleanup, fireEvent, render, waitFor } from "@testing-library/react-native";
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

// Follow-up 325 (replaces E-D04d's bone): while the receipt loads, its 320 pt
// box already stands in the Comprobante card, with the rosa 100 skeleton.
describe("Revisar pago while the receipt loads", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  it("holds the receipt's final box with the skeleton", async () => {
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
        screen.getByRole("button", { name: /^Confirmar pago de Carla Mendoza/ }),
      ).toBeOnTheScreen();
    });
    await fireEvent.press(screen.getByRole("button", { name: /^Confirmar pago de Carla Mendoza/ }));

    expect(await screen.findByTestId("receipt-frame")).toHaveStyle({ height: 320, width: "100%" });
    expect(screen.getByLabelText("Cargando: Comprobante de transferencia")).toHaveStyle({
      backgroundColor: "#EFE1DD",
    });
    expect(screen.queryByText("Cargando el comprobante…")).toBeNull();
  });
});
