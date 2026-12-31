import { cleanup, fireEvent, render } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";

import App from "../../App";
import { createClientRuntime, jsonResponse, routeFetcher } from "../test-support";
import { baseRoutes, intent, payment } from "./purchase-test-support";

jest.setTimeout(30_000);

const guzman = { taxId: "78228282", name: "Guzman" };
const notice = {
  id: "n1",
  category: "reminder",
  type: "purchase_unfinished",
  title: "Te falta un paso",
  message: "Si ya pagaste, envía tu comprobante.",
  destinationType: "plans",
  destinationId: intent.id,
  createdAt: new Date(Date.now() - 60_000).toISOString(),
  readAt: null,
};

/** Her payment was rejected; she started another one for `planId` and left it. */
async function openFromNotice(planId: string) {
  const screen = await render(
    <App
      runtime={createClientRuntime(
        routeFetcher({
          ...baseRoutes(0),
          "/api/v1/clients/current/invoice-data": () =>
            jsonResponse({
              invoiceData: guzman,
              savedInvoiceData: null,
              invoiceEveryPayment: false,
            }),
          "/api/v1/payments/current": () =>
            jsonResponse({ ...payment, state: "rejected", planId, invoiceData: guzman }),
          "/api/v1/purchase-intents/current": () => jsonResponse(intent),
          "/api/v1/notifications?limit=50": () =>
            jsonResponse({ items: [notice], hasMore: false, nextCursor: null }),
        }),
      )}
    />,
  );
  await fireEvent.press(
    await screen.findByRole("button", { name: /^Notificaciones/ }, { timeout: 10_000 }),
  );
  await fireEvent.press(await screen.findByText("Si ya pagaste, envía tu comprobante."));
  return screen;
}

// Follow-up 294 §3: another receipt after a rejection keeps that payment's
// invoice, whatever way leads back to it (V09-24).
describe("The invoice of a payment sent again from «Te falta un paso»", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  it("keeps «Factura» on with the rejected payment's data", async () => {
    const screen = await openFromNotice(intent.planId);

    expect(await screen.findByRole("switch", { name: "Factura" })).toBeChecked();
    expect(screen.getByText("NIT 78228282 · Guzman")).toBeOnTheScreen();
  });

  it("starts from her own setting for another Plan", async () => {
    const screen = await openFromNotice("plan-12");

    expect(await screen.findByRole("switch", { name: "Factura" })).not.toBeChecked();
  });
});
