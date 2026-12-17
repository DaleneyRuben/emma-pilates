import { cleanup, fireEvent, render, waitFor, within } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";

import App from "../../App";
import { createClientRuntime, jsonResponse, routeFetcher } from "../test-support";
import { openDetail, profile } from "./session-detail-test-support";

jest.setTimeout(20_000);

const hour = 60 * 60 * 1_000;
const guestPass = (usedClassStartsAt: string | null) => ({
  status: "active",
  subscription: {
    id: "subscription-guest",
    planName: "Pase de invitada",
    originalClassAllowance: 1,
    remainingClassAllowance: usedClassStartsAt === null ? 1 : 0,
    startsOn: "2026-09-11",
    endsOn: "2026-10-11",
    guestPass: { usedClassStartsAt },
  },
});
const withSubscription = (view: unknown) => ({
  "/api/v1/clients/current/subscription": () => jsonResponse(view),
});

// AFT-016 (owner, 2026-12-16): a guest or a client without a Plan has no plan
// a cancellation returns the class to, so she reads «Puedes cancelar hasta».
describe("Until when she may cancel, without a paid Plan", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  it("says «Puedes cancelar hasta» on the class detail without a Plan", async () => {
    const { screen } = await openDetail(withSubscription({ status: "none", subscription: null }));

    const row = screen.getByTestId("session-fact-cancel");
    expect(within(row).getByText("Puedes cancelar hasta")).toBeOnTheScreen();
    expect(screen.queryByText(/vuelve a tu plan/)).toBeNull();
  });

  it("says «Puedes cancelar hasta» on the class detail with a Guest Pass", async () => {
    const { screen } = await openDetail(withSubscription(guestPass(null)));

    const row = screen.getByTestId("session-fact-cancel");
    expect(within(row).getByText("Puedes cancelar hasta")).toBeOnTheScreen();
  });

  it("keeps «Cancela y vuelve a tu plan hasta» on the class detail with a Plan", async () => {
    const { screen } = await openDetail({});

    const row = screen.getByTestId("session-fact-cancel");
    expect(within(row).getByText("Cancela y vuelve a tu plan hasta")).toBeOnTheScreen();
  });

  // Review of PR 455: until her plan is known the row would guess the words.
  it("leaves the deadline row out while her plan cannot be read", async () => {
    const { screen } = await openDetail({
      "/api/v1/clients/current/subscription": () => jsonResponse({}, 503),
    });

    expect(screen.getByTestId("session-fact-places")).toBeOnTheScreen();
    expect(screen.queryByTestId("session-fact-cancel")).toBeNull();
  });

  it("says «Puedes cancelar hasta» on her booked guest class in Mis reservas", async () => {
    const startsAt = new Date(Date.now() + 30 * hour);
    const fetcher = routeFetcher({
      "/api/v1/clients/current": () => jsonResponse(profile),
      "/api/v1/clients/current/subscription": () => jsonResponse(guestPass(startsAt.toISOString())),
      "/api/v1/bookings": () =>
        jsonResponse([
          {
            kind: "booking",
            bookingId: "booking-guest",
            sessionId: "session-guest",
            classTypeName: "Mat Pilates",
            trainerName: "Daniela Ortiz",
            branchName: "Centro",
            startsAt: startsAt.toISOString(),
            endsAt: new Date(startsAt.getTime() + 50 * 60 * 1_000).toISOString(),
          },
        ]),
    });
    const screen = await render(<App runtime={createClientRuntime(fetcher)} />);
    await waitFor(
      () => expect(screen.getByRole("tab", { name: /^Mis reservas$/ })).toBeOnTheScreen(),
      { timeout: 10_000 },
    );
    await fireEvent.press(screen.getByRole("tab", { name: /^Mis reservas$/ }));

    const hero = await screen.findByTestId("bookings-next-class");
    await waitFor(() => {
      expect(within(hero).getByText(/^Puedes cancelar hasta /)).toBeOnTheScreen();
    });
    expect(within(hero).queryByText(/vuelve a tu plan/)).toBeNull();
  });
});
