import { cleanup, fireEvent, render, waitFor, within } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";
import { Dimensions } from "react-native";

import App from "../../App";
import { createStaffRuntime, jsonResponse, openToConfirm, routeFetcher } from "../test-support";

jest.setTimeout(20_000);

const administrator = {
  id: "staff-2",
  name: "Paola Mendoza",
  email: "paola.mendoza@example.com",
  phone: null,
  role: "administrator",
  branches: [],
};
const submittedAt = new Date(Date.now() - 20 * 60_000).toISOString();
const payment = (id: string, clientName: string) => ({
  amountDueCentavos: 56_000,
  clientName,
  id,
  planName: "Paquete de 8 clases",
  receiptAvailable: false,
  submittedAt,
});
const review = (id: string, clientName: string) => ({
  amountDueCentavos: 56_000,
  classAllowance: 8,
  clientName,
  creditAppliedCentavos: 0,
  decidedAt: null,
  durationDays: 30,
  durationMonths: 1,
  id,
  method: "transfer",
  planId: "plan-1",
  planName: "Paquete de 8 clases",
  planPriceCentavos: 56_000,
  receipt: null,
  receiptUrl: null,
  rejectionReason: null,
  state: "pending",
  submittedAt,
  subscriptionId: null,
});

// Audit E1 (decision 7, D02T): on a tablet the chosen payment's review stands
// beside Pagos pendientes, the chosen row filled; a tap changes it in place.
describe("Pagos pendientes on a tablet", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
    jest.restoreAllMocks();
  });

  it("shows the first payment's review beside the list and switches on a tap", async () => {
    jest
      .spyOn(Dimensions, "get")
      .mockReturnValue({ width: 1024, height: 1366, scale: 2, fontScale: 1 });
    const screen = await render(
      <App
        runtime={createStaffRuntime(
          routeFetcher({
            "/api/v1/staff-members/current": () => jsonResponse(administrator),
            "/api/v1/notifications/unread-count": () => jsonResponse({ unread: 0 }),
            "/api/v1/administrator/payments/pending": () =>
              jsonResponse([
                payment("payment-1", "Carla Mendoza"),
                payment("payment-2", "Andrea Roca"),
              ]),
            "/api/v1/administrator/payments/payment-1": () =>
              jsonResponse(review("payment-1", "Carla Mendoza")),
            "/api/v1/administrator/payments/payment-2": () =>
              jsonResponse(review("payment-2", "Andrea Roca")),
          }),
          "administrator",
        )}
      />,
    );
    await openToConfirm(screen);

    const detail = () => within(screen.getByTestId("list-detail-detail"));
    await waitFor(() =>
      expect(detail().getByText("Carla Mendoza · Paquete de 8 clases")).toBeOnTheScreen(),
    );
    expect(screen.getByTestId("pending-payment-payment-1")).toHaveStyle({
      backgroundColor: "#93615D",
    });
    // Rule 19: the list's total is the hero; the review's amount is a white card.
    expect(detail().getByTestId("review-amount-card")).toHaveStyle({ backgroundColor: "#FFFBFB" });
    // Beside the list the review has no way back of its own.
    expect(detail().queryByRole("button", { name: /^Volver/ })).toBeNull();

    await fireEvent.press(screen.getByRole("button", { name: "Revisar pago de Andrea Roca" }));
    await waitFor(() =>
      expect(detail().getByText("Andrea Roca · Paquete de 8 clases")).toBeOnTheScreen(),
    );
    expect(screen.getByRole("header", { name: "Pagos" })).toBeOnTheScreen();
  });

  // Review of #437: a payment decided beside the list stays in the panel with
  // its notice; the next payment does not slide under the admin's finger.
  it("keeps a rejected payment and its notice in the panel, on the list", async () => {
    jest
      .spyOn(Dimensions, "get")
      .mockReturnValue({ width: 1024, height: 1366, scale: 2, fontScale: 1 });
    let pending = [payment("payment-1", "Carla Mendoza"), payment("payment-2", "Andrea Roca")];
    let carla: Record<string, unknown> = review("payment-1", "Carla Mendoza");
    const screen = await render(
      <App
        runtime={createStaffRuntime(
          routeFetcher({
            "/api/v1/staff-members/current": () => jsonResponse(administrator),
            "/api/v1/notifications/unread-count": () => jsonResponse({ unread: 0 }),
            "/api/v1/administrator/payments/pending": () => jsonResponse(pending),
            "/api/v1/administrator/payments/payment-1": () => jsonResponse(carla),
            "/api/v1/administrator/payments/payment-2": () =>
              jsonResponse(review("payment-2", "Andrea Roca")),
            "POST /api/v1/administrator/payments/payment-1/reject": () => {
              pending = pending.slice(1);
              carla = { ...carla, state: "rejected", rejectionReason: "No coincide." };
              return jsonResponse(carla, 201);
            },
          }),
          "administrator",
        )}
      />,
    );
    await openToConfirm(screen);
    const detail = () => within(screen.getByTestId("list-detail-detail"));
    await waitFor(() =>
      expect(detail().getByText("Carla Mendoza · Paquete de 8 clases")).toBeOnTheScreen(),
    );

    await fireEvent.press(detail().getByRole("button", { name: "Rechazar" }));
    await fireEvent.changeText(detail().getByLabelText("Motivo del rechazo"), "No coincide.");
    await fireEvent.press(detail().getByRole("button", { name: "Confirmar rechazo" }));

    await waitFor(() => expect(detail().getByText("Pago rechazado")).toBeOnTheScreen());
    expect(detail().getByText("Carla Mendoza · Paquete de 8 clases")).toBeOnTheScreen();
    expect(detail().queryByText("Andrea Roca · Paquete de 8 clases")).toBeNull();
    expect(screen.getByRole("header", { name: "Pagos" })).toBeOnTheScreen();
  });

  // Follow-up 329: «Revisados» opens the first decided payment beside its list.
  it("shows a decided payment's review, with who decided it, beside Revisados", async () => {
    jest
      .spyOn(Dimensions, "get")
      .mockReturnValue({ width: 1024, height: 1366, scale: 2, fontScale: 1 });
    const decidedAt = new Date(Date.now() - 1_000).toISOString();
    const screen = await render(
      <App
        runtime={createStaffRuntime(
          routeFetcher({
            "/api/v1/staff-members/current": () => jsonResponse(administrator),
            "/api/v1/notifications/unread-count": () => jsonResponse({ unread: 0 }),
            "/api/v1/administrator/payments/pending": () =>
              jsonResponse([payment("payment-1", "Carla Mendoza")]),
            "/api/v1/administrator/payments/payment-1": () =>
              jsonResponse(review("payment-1", "Carla Mendoza")),
            "/api/v1/administrator/payments/decided": () =>
              jsonResponse({
                items: [
                  {
                    amountDueCentavos: 56_000,
                    clientName: "Lucía Paz",
                    clientPhoto: null,
                    decidedAt,
                    decidedByName: "Paola Mendoza",
                    id: "payment-9",
                    kind: "plan",
                    outcome: "rejected",
                    planName: "Paquete de 8 clases",
                  },
                ],
                nextCursor: null,
              }),
            "/api/v1/administrator/payments/payment-9": () =>
              jsonResponse({
                ...review("payment-9", "Lucía Paz"),
                decidedAt,
                decidedByName: "Paola Mendoza",
                rejectionReason: "El monto no coincide",
                state: "rejected",
              }),
          }),
          "administrator",
        )}
      />,
    );
    await openToConfirm(screen);
    await screen.findByTestId("pending-payment-payment-1");

    await fireEvent.press(screen.getByRole("tab", { name: "Revisados" }));

    const detail = () => within(screen.getByTestId("list-detail-detail"));
    await waitFor(() =>
      expect(detail().getByText("Rechazado por Paola Mendoza")).toBeOnTheScreen(),
    );
    expect(screen.getByTestId("reviewed-payment-payment-9")).toHaveStyle({
      backgroundColor: "#93615D",
    });
  });
});
