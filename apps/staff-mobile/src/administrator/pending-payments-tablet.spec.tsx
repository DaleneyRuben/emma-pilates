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
    expect(detail().getByTestId("review-amount-card")).toHaveStyle({
      backgroundColor: "transparent",
    });
    // Follow-up 379: its buttons end the content, so nothing fades over them.
    await fireEvent(detail().getByTestId("review-amount-card"), "layout", {
      nativeEvent: { layout: { height: 400, width: 560, x: 0, y: 0 } },
    });
    await fireEvent(detail().getByTestId("review-amount-card"), "contentSizeChange", 560, 900);
    expect(screen.queryByTestId("foot-fade")).toBeNull();
    // Beside the list the review has no way back of its own.
    expect(detail().queryByRole("button", { name: /^Volver/ })).toBeNull();
    // Audit 2-65: «Rechazar» does, to the review.
    await fireEvent.press(detail().getByRole("button", { name: "Rechazar" }));
    expect(detail().getByRole("header", { name: "Rechazar pago de Carla" })).toBeOnTheScreen();
    await fireEvent.press(detail().getByRole("button", { name: "Volver" }));
    expect(detail().getByRole("header", { name: "Confirmar pago de Carla" })).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole("button", { name: /^Confirmar pago de Andrea Roca/ }));
    await waitFor(() =>
      expect(detail().getByText("Andrea Roca · Paquete de 8 clases")).toBeOnTheScreen(),
    );
    expect(screen.getByRole("header", { name: "Pagos" })).toBeOnTheScreen();
  });

  // Decision 5.1 (E-D02T, E-D39T): a payment decided beside the list opens the
  // next one in the panel, with a brief notice and its place in the queue.
  it("opens the next payment in the panel once one is rejected", async () => {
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

    expect(detail().getByText("1 de 2 por confirmar")).toBeOnTheScreen();
    expect(detail().getByRole("header", { name: "Confirmar pago de Carla" })).toBeOnTheScreen();

    await fireEvent.press(detail().getByRole("button", { name: "Rechazar" }));
    await fireEvent.press(detail().getByRole("radio", { name: "Otro motivo" }));
    await fireEvent.changeText(detail().getByLabelText("Mensaje para la clienta"), "No coincide.");
    await fireEvent.press(detail().getByRole("button", { name: "Confirmar rechazo" }));

    await waitFor(() =>
      expect(detail().getByText("Andrea Roca · Paquete de 8 clases")).toBeOnTheScreen(),
    );
    // Under the panel's title, never over its actions (iPad, 2026-12-23).
    expect(detail().getByText("Rechazaste el pago de Carla")).toBeOnTheScreen();
    expect(detail().getByTestId("review-decided-notice")).toHaveStyle({ position: "relative" });
    expect(detail().getByText("2 de 2 por confirmar")).toBeOnTheScreen();
    expect(screen.getByTestId("pending-payment-payment-2")).toHaveStyle({
      backgroundColor: "#93615D",
    });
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
