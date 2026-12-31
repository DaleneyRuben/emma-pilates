import { cleanup, fireEvent, waitFor } from "@testing-library/react-native";
import { addCivilDays, boliviaCivilDate, clearMobileQueryCache } from "@pilates/mobile-core";

import { formatCivilDate } from "../home/home-format";
import { payment } from "../payments/purchase-test-support";
import { jsonResponse } from "../test-support";
import { expectNeutralReason, expectNoCancelRow } from "./blocked-footer-test-support";
import { openDetail, startsAt, subscription } from "./session-detail-test-support";

const inReview = "Tu pago está en revisión. Podrás reservar cuando lo confirmemos.";

jest.setTimeout(20_000);

const noPlan = {
  "/api/v1/clients/current/subscription": () =>
    jsonResponse({ status: "none", subscription: null }),
};
const pendingPayment = { ...payment, amountDueCentavos: 50_200 };
const rejectedPayment = {
  ...payment,
  state: "rejected",
  rejectionReason: "El monto del comprobante no coincide con el plan.",
};

// Walkthrough n.º 19 and 22, follow-up 246 (C04c–C04f): the class detail
// names the reason Reservar is off instead of «No te quedan clases».
describe("Client Session detail when Reservar is off", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  // Redesign round 2 (C04c): only the solid «Ver planes», in place of the
  // off «Reservar esta clase»; no lock and no «Necesitas un plan activo».
  it("asks a Client without a Plan to buy one (C04c)", async () => {
    const { screen } = await openDetail(noPlan);

    expect(screen.queryByText("Necesitas un plan activo")).toBeNull();
    expect(
      screen.queryByTestId("session-no-plan-lock", { includeHiddenElements: true }),
    ).toBeNull();
    expect(screen.queryByRole("button", { name: "Reservar esta clase" })).toBeNull();
    expect(screen.queryByText("Necesitas un plan para reservar.")).toBeNull();
    expect(screen.queryByRole("button", { name: "Comprar un plan" })).toBeNull();

    await fireEvent.press(screen.getByRole("button", { name: "Ver planes" }));
    await waitFor(() => {
      expect(screen.getByText("Elige tu plan")).toBeOnTheScreen();
    });
  });

  // Follow-up 337h (Option A): the reason once, in a neutral line, and the
  // next step as the outlined button; no off button and no cancel row.
  it("says there are no classes left and offers a plan (C04d)", async () => {
    const { screen } = await openDetail({}, 0);

    expectNeutralReason(screen, "No te quedan clases en tu plan.");
    expect(screen.queryByText("Sin clases en tu plan")).toBeNull();
    expect(screen.queryByRole("button", { name: "Reservar esta clase" })).toBeNull();
    expect(screen.getByRole("button", { name: "Comprar un plan" })).toBeOnTheScreen();
    expectNoCancelRow(screen);
  });

  // Audit V02-05: five classes left, and the class is after her Plan's last day.
  describe("a class after her Plan ends", () => {
    const today = boliviaCivilDate(new Date());
    const tomorrow = new Date(startsAt.getTime() + 24 * 60 * 60 * 1_000);
    const plan = subscription(5).subscription;
    const openTomorrow = (
      routes: Parameters<typeof openDetail>[0] = {},
      next: { startsOn: string } | null = null,
      seats = 3,
    ) =>
      openDetail(
        {
          "/api/v1/clients/current/subscription": () =>
            jsonResponse({
              status: "expiring_soon",
              subscription: { ...plan, endsOn: today },
              nextSubscription: next === null ? null : { ...plan, id: "subscription-2", ...next },
            }),
          ...routes,
        },
        5,
        seats,
        {},
        tomorrow,
      );
    const reason = `Tu plan termina el ${formatCivilDate(today)}.`;

    it.each([
      ["with places", 3],
      ["full", 0],
    ])("says when it ends and offers the next one, %s", async (_, seats) => {
      const { screen } = await openTomorrow({}, null, seats);

      expectNeutralReason(screen, reason);
      expect(screen.queryByRole("button", { name: "Reservar esta clase" })).toBeNull();
      expect(screen.queryByRole("button", { name: "Unirme a la lista de espera" })).toBeNull();
      expect(screen.getByRole("button", { name: "Comprar un plan" })).toBeOnTheScreen();
      expectNoCancelRow(screen);
    });

    it("puts her next payment in review first", async () => {
      const { screen } = await openTomorrow({
        "/api/v1/payments/current": () => jsonResponse(pendingPayment),
      });

      expectNeutralReason(screen, inReview);
      expect(screen.queryByText(reason)).toBeNull();
    });

    it("names the next Plan's start before it, and books what it covers", async () => {
      const later = addCivilDays(today, 9);
      const { screen } = await openTomorrow({}, { startsOn: later });
      expectNeutralReason(screen, `Tu plan empieza el ${formatCivilDate(later)}.`);
      expect(screen.queryByRole("button", { name: "Comprar un plan" })).toBeNull();
      await cleanup();
      clearMobileQueryCache();

      const covered = await openTomorrow({}, { startsOn: addCivilDays(today, 1) });
      expect(covered.screen.getByRole("button", { name: "Reservar esta clase" })).toBeEnabled();
    });
  });

  it("says the payment is in review and opens Estado del pago (C04e)", async () => {
    const { screen } = await openDetail({
      ...noPlan,
      "/api/v1/payments/current": () => jsonResponse(pendingPayment),
    });

    expectNeutralReason(screen, inReview);
    expect(screen.queryByText("Pago en revisión")).toBeNull();
    expect(screen.queryByRole("button", { name: "Reservar esta clase" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Comprar un plan" })).toBeNull();
    expectNoCancelRow(screen);

    await fireEvent.press(screen.getByRole("button", { name: "Ver mi pago" }));
    await waitFor(() => {
      expect(screen.getByText("Tu pago está en revisión")).toBeOnTheScreen();
    });
  });

  it("puts the payment in review before a Plan with no classes left", async () => {
    const { screen } = await openDetail(
      { "/api/v1/payments/current": () => jsonResponse(pendingPayment) },
      0,
    );

    expect(screen.getByText(inReview)).toBeOnTheScreen();
    expect(screen.queryByText("No te quedan clases en tu plan.")).toBeNull();
  });

  it("still books with classes left while a renewal is in review", async () => {
    const { screen } = await openDetail({
      "/api/v1/payments/current": () => jsonResponse(pendingPayment),
    });

    expect(screen.getByRole("button", { name: "Reservar esta clase" })).toBeEnabled();
    expect(screen.queryByText(inReview)).toBeNull();
  });

  it("offers another receipt for the same Plan after a rejection (C04f)", async () => {
    const created = jest.fn();
    const { screen } = await openDetail({
      ...noPlan,
      "/api/v1/payments/current": () => jsonResponse(rejectedPayment),
      "POST /api/v1/purchase-intents": (init) => {
        created(JSON.parse(String(init?.body)));
        return jsonResponse({ code: "not_found", status: 404 }, 404);
      },
    });

    expectNeutralReason(screen, "No pudimos confirmar tu pago.");
    expect(screen.queryByText("Pago no confirmado")).toBeNull();
    expect(screen.queryByRole("button", { name: "Reservar esta clase" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Comprar un plan" })).toBeNull();
    expectNoCancelRow(screen);

    await fireEvent.press(screen.getByRole("button", { name: "Subir otro comprobante" }));
    await waitFor(() => {
      expect(created).toHaveBeenCalledWith({
        planId: payment.planId,
        expectedAmountCentavos: payment.amountDueCentavos,
      });
    });
  });
});
