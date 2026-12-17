import { cleanup, fireEvent, waitFor, within } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";

import { jsonResponse } from "../test-support";
import { expectNeutralReason, expectNoCancelRow } from "./blocked-footer-test-support";
import { detail, openDetail, subscription } from "./session-detail-test-support";

jest.setTimeout(20_000);

const pause = (regularization: string) => ({
  ...subscription(5),
  canRequestFreeze: false,
  pause: {
    paymentId: "payment-9",
    reason: "El banco no muestra la transferencia.",
    observedAt: "2026-11-27T15:00:00.000Z",
    amountDueCentavos: 186_200,
    regularization,
  },
});

// Follow-up 331 (C6): the server refuses a Booking or a waitlist entry while
// an observed payment holds the Plan, so the class detail says it before the tap.
describe("Client Session detail while the Plan is on hold", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  it("says the Plan is on hold and offers to regularize instead of booking", async () => {
    const { screen } = await openDetail({
      "/api/v1/clients/current/subscription": () => jsonResponse(pause("awaiting_receipt")),
      "/api/v1/sessions/session-1": () => jsonResponse(detail(3)),
    });

    expect(
      within(screen.getByTestId("session-pause-notice")).getByText("Tu plan está en pausa"),
    ).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: "Reservar esta clase" })).toBeNull();
    // C04p (round 2): the notice says it once; no line under the button.
    expect(
      screen.queryByText("Tu plan está en pausa: regulariza tu pago para reservar."),
    ).toBeNull();
    // The class's facts stay, the free cancellation line included.
    expect(screen.getByText("Cancela y vuelve a tu plan hasta")).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole("button", { name: "Regularizar mi pago" }));

    expect(await screen.findByText("Regulariza tu pago")).toBeOnTheScreen();
  });

  it("closes the waitlist of a full class too", async () => {
    const { screen } = await openDetail(
      { "/api/v1/clients/current/subscription": () => jsonResponse(pause("rejected")) },
      5,
      0,
    );

    expect(screen.queryByRole("button", { name: "Unirme a la lista de espera" })).toBeNull();
    expect(screen.getByRole("button", { name: "Regularizar mi pago" })).toBeOnTheScreen();
  });

  it("says the receipt is in review, with nothing to send", async () => {
    const { screen } = await openDetail({
      "/api/v1/clients/current/subscription": () => jsonResponse(pause("in_review")),
    });

    expect(screen.getByText("Tu plan está en pausa")).toBeOnTheScreen();
    // Follow-up 337h (Option A): the same neutral line as C04e, no off button.
    expect(screen.queryByText(/^Te avisamos apenas el estudio lo confirme/)).toBeNull();
    expectNeutralReason(screen, "Tu pago está en revisión. Podrás reservar cuando lo confirmemos.");
    expect(screen.queryByRole("button", { name: "Reservar esta clase" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Regularizar mi pago" })).toBeNull();
    // Review of PR 455: a blocked state drops the cancel row (337h).
    expectNoCancelRow(screen);
  });

  it("names the hold when the server refuses a Booking made before it showed", async () => {
    const { screen } = await openDetail({
      "POST /api/v1/sessions/session-1/bookings": () =>
        jsonResponse({ code: "subscription_paused", status: 409 }, 409),
    });

    await fireEvent.press(screen.getByRole("button", { name: "Reservar esta clase" }));

    await waitFor(() =>
      expect(
        screen.getByText("Tu plan está en pausa: regulariza tu pago para reservar."),
      ).toBeOnTheScreen(),
    );
    // Option A: a refusal a retry cannot fix is the neutral line, Reservar goes.
    expectNeutralReason(screen, "Tu plan está en pausa: regulariza tu pago para reservar.");
    expect(screen.queryByRole("button", { name: "Reservar esta clase" })).toBeNull();
  });
});
