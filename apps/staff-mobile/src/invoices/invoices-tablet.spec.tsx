import { cleanup, fireEvent, render, waitFor, within } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";
import { Dimensions } from "react-native";

import App from "../../App";
import { createStaffRuntime, jsonResponse, routeFetcher } from "../test-support";

jest.setTimeout(20_000);

const invoice = (paymentId: string, clientName: string) => ({
  amountDueCentavos: 50_200,
  clientId: `client-${paymentId}`,
  clientName,
  confirmedAt: "2026-11-25T23:40:00.000Z",
  file: null,
  invoiceData: { name: clientName, taxId: "123456" },
  invoiceIssued: null,
  method: "transfer",
  paymentId,
  purchaseLabel: "Paquete de 8 clases",
  voided: false,
});
const mariana = invoice("payment-9", "Mariana Quiroga");
const lucia = invoice("payment-10", "Lucía Fernández");

// Audit E1 (decision 7, D16T): on a tablet the chosen invoice stands beside Facturas.
describe("Facturas on a tablet", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
    jest.restoreAllMocks();
  });

  it("shows the first invoice beside the list and switches on a tap", async () => {
    jest
      .spyOn(Dimensions, "get")
      .mockReturnValue({ width: 1024, height: 1366, scale: 2, fontScale: 1 });
    const screen = await render(
      <App
        runtime={createStaffRuntime(
          routeFetcher({
            "/api/v1/staff-members/current": () =>
              jsonResponse({
                branches: [],
                email: "staff@example.com",
                id: "staff-9",
                name: "Paola Mendoza",
                phone: null,
                role: "administrator",
              }),
            "/api/v1/notifications/unread-count": () => jsonResponse({ unread: 0 }),
            "/api/v1/administrator/payments/pending": () => jsonResponse([]),
            "/api/v1/staff/invoices": () => jsonResponse({ items: [mariana, lucia] }),
            "/api/v1/staff/payments/payment-9/invoice": () => jsonResponse(mariana),
            "/api/v1/staff/payments/payment-10/invoice": () => jsonResponse(lucia),
          }),
          "administrator",
        )}
      />,
    );
    await fireEvent.press(await screen.findByRole("button", { name: "Facturas, 2, Por subir" }));

    const detail = () => within(screen.getByTestId("list-detail-detail"));
    await waitFor(() => expect(detail().getAllByText(/Mariana Quiroga/).length).toBeGreaterThan(0));
    expect(detail().queryByRole("button", { name: /^Volver/ })).toBeNull();

    await fireEvent.press(screen.getByRole("button", { name: /^Lucía Fernández,/ }));
    await waitFor(() => expect(detail().getAllByText(/Lucía Fernández/).length).toBeGreaterThan(0));
    expect(detail().queryByText(/Mariana Quiroga/)).toBeNull();
    expect(screen.getByRole("button", { name: /^Lucía Fernández,/ })).toHaveStyle({
      backgroundColor: "#93615D",
    });
  });
});
