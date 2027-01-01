import { cleanup, fireEvent, render, waitFor, within } from "@testing-library/react-native";
import { boliviaCivilDate, clearMobileQueryCache } from "@pilates/mobile-core";

import App from "../../App";
import { createClientRuntime, jsonResponse, routeFetcher } from "../test-support";
import { detail, insideWindowStartsAt, openDetail, profile } from "./session-detail-test-support";

jest.setTimeout(20_000);

const hour = 60 * 60 * 1_000;
const guestPass = (usedClassStartsAt: string) => ({
  status: "active",
  subscription: {
    id: "subscription-guest",
    planName: "Pase de invitada",
    originalClassAllowance: 1,
    remainingClassAllowance: 0,
    startsOn: "2026-09-11",
    endsOn: "2026-10-11",
    guestPass: { usedClassStartsAt },
  },
});

// Follow-up 337c (owner, AFT-016): her guest class returns to no plan, so the
// sheets say what an on-time cancel keeps (C05c3) and what a late one costs (C04z4).
describe("Cancelling her guest class", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  it("says she can book another class with her pass (C05c3)", async () => {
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
            subscriptionId: "subscription-guest",
            classTypeName: "Mat Pilates",
            trainerName: "Daniela Ortiz",
            branchName: "Achumani",
            startsAt: startsAt.toISOString(),
            endsAt: new Date(startsAt.getTime() + 50 * 60 * 1_000).toISOString(),
          },
        ]),
    });
    const screen = await render(<App runtime={createClientRuntime(fetcher)} />);
    await fireEvent.press(
      await screen.findByRole("tab", { name: /^Mis reservas$/ }, { timeout: 10_000 }),
    );
    const hero = await screen.findByTestId("bookings-next-class");
    await waitFor(() =>
      expect(within(hero).getByText(/^Puedes cancelar hasta /)).toBeOnTheScreen(),
    );

    await fireEvent.press(within(hero).getByRole("button", { name: "Cancelar reserva" }));

    const facts = within(await screen.findByTestId("cancel-facts"));
    expect(facts.getByText("Podrás reservar otra clase")).toBeOnTheScreen();
    expect(facts.queryByText("La clase vuelve a tu plan")).toBeNull();
  });

  it("says a late cancel costs her guest class (C04z4)", async () => {
    const startsAt = insideWindowStartsAt;
    const endsAt = new Date(startsAt.getTime() + 50 * 60 * 1_000);
    const { screen } = await openDetail(
      {
        "/api/v1/clients/current/subscription": () =>
          jsonResponse(guestPass(startsAt.toISOString())),
        "/api/v1/sessions/session-1": () =>
          jsonResponse({
            ...detail(3),
            startsAt: startsAt.toISOString(),
            endsAt: endsAt.toISOString(),
            yourBooking: {
              relation: "this_class",
              bookingId: "booking-1",
              classTypeName: "Reformer Pilates",
              startsAt: startsAt.toISOString(),
              endsAt: endsAt.toISOString(),
            },
          }),
      },
      5,
      3,
      {},
      startsAt,
    );

    const footer = within(screen.getByTestId("session-footer"));
    await fireEvent.press(await footer.findByRole("button", { name: "Cancelar reserva" }));

    const sheet = within(await screen.findByTestId("session-late-cancel-sheet"));
    expect(
      sheet.getByText("Faltan menos de 2 h 30: pierdes tu clase de invitada."),
    ).toBeOnTheScreen();
    expect(sheet.getByRole("button", { name: "Sí, cancelar y perder mi clase" })).toBeOnTheScreen();
    expect(sheet.queryByText(/descuenta/)).toBeNull();
  });

  // Review of PR 455: a class on the days of a Plan bought over the pass is
  // that Plan's, even once it took the Plan's last class.
  it("keeps the plan's words for a class of the Plan bought over the pass", async () => {
    const startsAt = insideWindowStartsAt;
    const endsAt = new Date(startsAt.getTime() + 50 * 60 * 1_000);
    const { screen } = await openDetail(
      {
        "/api/v1/clients/current/subscription": () =>
          jsonResponse({
            ...guestPass("2026-09-12T14:00:00.000Z"),
            nextSubscription: {
              id: "subscription-plan",
              planName: "Mensual 12 clases",
              originalClassAllowance: 12,
              remainingClassAllowance: 0,
              startsOn: boliviaCivilDate(new Date(Date.now() - 24 * hour)),
              endsOn: boliviaCivilDate(new Date(Date.now() + 29 * 24 * hour)),
            },
          }),
        "/api/v1/sessions/session-1": () =>
          jsonResponse({
            ...detail(3),
            startsAt: startsAt.toISOString(),
            endsAt: endsAt.toISOString(),
            yourBooking: {
              relation: "this_class",
              bookingId: "booking-1",
              classTypeName: "Reformer Pilates",
              startsAt: startsAt.toISOString(),
              endsAt: endsAt.toISOString(),
            },
          }),
      },
      5,
      3,
      {},
      startsAt,
    );

    const footer = within(screen.getByTestId("session-footer"));
    await fireEvent.press(await footer.findByRole("button", { name: "Cancelar reserva" }));

    const sheet = within(await screen.findByTestId("session-late-cancel-sheet"));
    expect(sheet.getByText("Faltan menos de 2 h 30: se descuenta de tu plan.")).toBeOnTheScreen();
    expect(
      sheet.getByRole("button", { name: "Sí, cancelar y descontar la clase" }),
    ).toBeOnTheScreen();
  });
});
