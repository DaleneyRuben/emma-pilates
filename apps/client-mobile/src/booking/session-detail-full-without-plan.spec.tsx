import { cleanup, fireEvent, waitFor } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";

import { payment } from "../payments/purchase-test-support";
import { jsonResponse } from "../test-support";
import { expectNeutralReason, expectNoCancelRow } from "./blocked-footer-test-support";
import { insideWindowStartsAt, openDetail } from "./session-detail-test-support";

jest.setTimeout(20_000);

const noPlan = {
  "/api/v1/clients/current/subscription": () =>
    jsonResponse({ status: "none", subscription: null }),
};
const join = { name: "Unirme a la lista de espera" };

// The waitlist needs an active Plan (booking CONTEXT.md, Waitlist), so a full
// class says what one with places says: C04c and C04e.
describe("A full class for a Client without a Plan", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  it("offers the plans, not a waitlist she cannot join", async () => {
    const { screen } = await openDetail(noPlan, 5, 0);

    expect(screen.queryByRole("button", join)).toBeNull();
    await fireEvent.press(screen.getByRole("button", { name: "Ver planes" }));
    await waitFor(() => expect(screen.getByText("Elige tu plan")).toBeOnTheScreen());
  });

  it("says her payment is in review", async () => {
    const { screen } = await openDetail(
      {
        ...noPlan,
        "/api/v1/payments/current": () => jsonResponse({ ...payment, amountDueCentavos: 50_200 }),
      },
      5,
      0,
    );

    expect(screen.queryByRole("button", join)).toBeNull();
    expectNeutralReason(screen, "Tu pago está en revisión. Podrás reservar cuando lo confirmemos.");
    expect(screen.getByRole("button", { name: "Ver mi pago" })).toBeOnTheScreen();
    expectNoCancelRow(screen);
  });

  it("still says the waitlist is closed inside the window", async () => {
    const { screen } = await openDetail(noPlan, 5, 0, {}, insideWindowStartsAt);

    expectNeutralReason(screen, "La lista de espera ya está cerrada.");
  });

  it("offers the waitlist with a Plan, also with no classes left", async () => {
    const { screen } = await openDetail({}, 0, 0);

    expect(screen.getByRole("button", join)).toBeEnabled();
  });
});
