import { cleanup, fireEvent, render, waitFor, within } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";

import App from "../../App";
import { createStaffRuntime, jsonResponse, openToConfirm, routeFetcher } from "../test-support";

jest.setTimeout(20_000);

const valeria = {
  id: "payment-1",
  clientName: "Valeria Quiroga",
  planName: "Paquete de 12 clases",
  kind: "plan",
  amountDueCentavos: 69_700,
  submittedAt: new Date(Date.now() - 5 * 60_000).toISOString(),
  receiptAvailable: true,
};
const decidedAt = "2026-11-27T14:15:00.000Z";

const reviewOf = (extra: Record<string, unknown>) => ({
  id: valeria.id,
  method: "transfer",
  state: "confirmed",
  kind: "plan",
  planId: "plan-12",
  planName: valeria.planName,
  durationDays: 30,
  durationMonths: 1,
  classAllowance: 12,
  planPriceCentavos: valeria.amountDueCentavos,
  creditAppliedCentavos: 0,
  amountDueCentavos: valeria.amountDueCentavos,
  startsOn: "2026-11-01",
  submittedAt: valeria.submittedAt,
  decidedAt,
  decidedByName: "Paola Mendoza",
  rejectionReason: null,
  subscriptionId: "subscription-1",
  clientName: valeria.clientName,
  clientPhoto: null,
  invoiceData: null,
  receipt: { imageAssetId: "asset-1", mediaType: "image/png" },
  receiptUrl: `/api/v1/administrator/payments/${valeria.id}/receipt`,
  paused: false,
  regularizationPending: false,
  ...extra,
});

const pngBytes = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);

async function openReview(
  review: ReturnType<typeof reviewOf>,
  extraRoutes: Parameters<typeof routeFetcher>[0] = {},
  pending: Record<string, unknown> = valeria,
) {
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
          "/api/v1/administrator/payments/pending": () => jsonResponse([pending]),
          "/api/v1/administrator/payments/payment-1": () => jsonResponse(review),
          "/api/v1/administrator/payments/payment-1/receipt": () =>
            new Response(pngBytes, { headers: { "Content-Type": "image/png" }, status: 200 }),
          ...extraRoutes,
        }),
        "administrator",
      )}
    />,
  );
  await openToConfirm(screen);
  const row = await screen.findByTestId("pending-payment-payment-1", {}, { timeout: 10_000 });
  return { row, screen };
}

// Booking ADR-0015 (follow-up 331): the Administrator observes a confirmed
// Plan transfer whose money did not arrive (S1, S2), reviews the new receipt
// (S4) and reads who approved, voided or observed it, and why (S5).
describe("Observar pago", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  it("observes a confirmed transfer with the reason she will read", async () => {
    let observedNow = false;
    const observe = jest.fn<Response, [RequestInit | undefined]>(() => {
      observedNow = true;
      return jsonResponse({ paymentId: valeria.id, observationId: "observation-1" }, 201);
    });
    const { row, screen } = await openReview(reviewOf({}), {
      "POST /api/v1/administrator/payments/payment-1/observe": observe,
      "/api/v1/administrator/payments/payment-1": () =>
        jsonResponse(
          observedNow
            ? reviewOf({
                paused: true,
                observedAt: "2026-12-04T15:20:00.000Z",
                observedByName: "Paola Mendoza",
                observeReason: "El banco no muestra la transferencia.",
              })
            : reviewOf({}),
        ),
    });
    await fireEvent.press(row);

    expect(
      await screen.findByText(
        "Si el dinero no llegó, el plan queda en pausa hasta que la clienta lo regularice.",
      ),
    ).toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId("review-observe"));

    const sheet = await screen.findByTestId("observe-sheet");
    expect(
      within(sheet).getByText(
        "Valeria verá el motivo y su plan quedará en pausa hasta que envíe un comprobante nuevo. Sus clases reservadas siguen en pie.",
      ),
    ).toBeOnTheScreen();
    expect(
      within(sheet).getByText("La clienta lo verá tal cual. Máximo 300 caracteres."),
    ).toBeOnTheScreen();
    expect(within(sheet).getByTestId("observe-confirm")).toBeDisabled();
    await fireEvent.changeText(
      within(sheet).getByTestId("observe-reason"),
      "  El banco no muestra la transferencia. ",
    );
    await fireEvent.press(within(sheet).getByTestId("observe-confirm"));

    await waitFor(() => expect(observe).toHaveBeenCalled());
    expect(JSON.parse(String(observe.mock.calls[0]?.[0]?.body))).toEqual({
      reason: "El banco no muestra la transferencia.",
    });

    // She stays on the review, which now reads the hold, not on Hoy.
    expect(await screen.findByText("Pago observado")).toBeOnTheScreen();
    await waitFor(() => expect(screen.getByTestId("review-state")).toHaveTextContent("En pausa"));
    expect(
      within(screen.getByTestId("review-observed-by")).getByText("Observado por Paola Mendoza"),
    ).toBeOnTheScreen();
    expect(screen.queryByTestId("review-observe")).toBeNull();
    expect(screen.queryByTestId("observe-sheet")).toBeNull();
  });

  it("shows who observed it and why while it is on hold, and offers no second observation", async () => {
    const { row, screen } = await openReview(
      reviewOf({
        paused: true,
        observedAt: "2026-12-04T15:20:00.000Z",
        observedByName: "Andrea Vaca Díez",
        observeReason: "El banco no muestra la transferencia.",
      }),
    );
    await fireEvent.press(row);

    const observed = await screen.findByTestId("review-observed-by");
    expect(within(observed).getByText("Observado por Andrea Vaca Díez")).toBeOnTheScreen();
    expect(within(screen.getByTestId("review-reason")).getByText("Motivo")).toBeOnTheScreen();
    expect(screen.getByText("El banco no muestra la transferencia.")).toBeOnTheScreen();
    expect(screen.getByTestId("review-state")).toHaveTextContent("En pausa");
    expect(screen.queryByTestId("review-observe")).toBeNull();
  });

  it("names who approved and voided a voided sale, and why", async () => {
    const { row, screen } = await openReview(
      reviewOf({
        state: "voided",
        voidedAt: "2026-12-04T20:40:00.000Z",
        voidedByName: "Emma Rojas",
        voidReason: "Se vendió el plan equivocado; se rehace la venta.",
      }),
    );
    await fireEvent.press(row);

    expect(await screen.findByText("Pago anulado")).toBeOnTheScreen();
    expect(screen.getByTestId("review-state")).toHaveTextContent("Anulada");
    expect(
      within(screen.getByTestId("review-decided-by")).getByText("Aprobado por Paola Mendoza"),
    ).toBeOnTheScreen();
    expect(
      within(screen.getByTestId("review-voided-by")).getByText("Anulado por Emma Rojas"),
    ).toBeOnTheScreen();
    expect(screen.getByText("Se vendió el plan equivocado; se rehace la venta.")).toBeOnTheScreen();
    expect(screen.queryByTestId("review-observe")).toBeNull();
  });

  it("queues a new receipt tagged «Regularización» and approves it", async () => {
    const approve = jest.fn(() => new Response(null, { status: 204 }));
    const { row, screen } = await openReview(
      reviewOf({
        paused: true,
        regularizationPending: true,
        observedAt: "2026-12-04T15:20:00.000Z",
        observedByName: "Andrea Vaca Díez",
        observeReason: "El banco no muestra la transferencia.",
      }),
      { "POST /api/v1/administrator/payments/payment-1/regularization/approve": approve },
      { ...valeria, regularization: true },
    );
    expect(within(row).getByText("Regularización")).toBeOnTheScreen();
    await fireEvent.press(row);

    await fireEvent.press(await screen.findByTestId("review-confirm"));
    await waitFor(() => expect(approve).toHaveBeenCalled());
  });

  it("rejects a new receipt with a reason", async () => {
    const reject = jest.fn<Response, [RequestInit | undefined]>(
      () => new Response(null, { status: 204 }),
    );
    const { row, screen } = await openReview(
      reviewOf({ paused: true, regularizationPending: true }),
      { "POST /api/v1/administrator/payments/payment-1/regularization/reject": reject },
      { ...valeria, regularization: true },
    );
    await fireEvent.press(row);

    await fireEvent.press(await screen.findByTestId("review-reject"));
    await fireEvent.changeText(
      await screen.findByTestId("review-reject-reason"),
      "El monto no coincide.",
    );
    await fireEvent.press(screen.getByTestId("review-reject-confirm"));

    await waitFor(() => expect(reject).toHaveBeenCalled());
    expect(JSON.parse(String(reject.mock.calls[0]?.[0]?.body))).toEqual({
      reason: "El monto no coincide.",
    });
  });
});
