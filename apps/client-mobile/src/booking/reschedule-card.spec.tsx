import { cleanup, fireEvent, render, waitFor, within } from "@testing-library/react-native";
import { boliviaCivilDate, civilDateRange, clearMobileQueryCache } from "@pilates/mobile-core";

import App from "../../App";
import { createClientRuntime, jsonResponse, routeFetcher } from "../test-support";

jest.setTimeout(20_000);

const profile = {
  id: "client-1",
  name: "Lucía Fernández",
  email: "lucia@example.com",
  phone: null,
  referralCode: "REF-LUCIA",
};
const active = {
  status: "active",
  subscription: {
    id: "subscription-1",
    planName: "Paquete de 8 clases",
    originalClassAllowance: 8,
    remainingClassAllowance: 5,
    startsOn: "2026-09-11",
    endsOn: "2026-10-11",
  },
};
const hour = 60 * 60 * 1_000;
const facts = (startsAt: Date) => ({
  startsAt: startsAt.toISOString(),
  endsAt: new Date(startsAt.getTime() + 50 * 60 * 1_000).toISOString(),
});
const insideWindow = {
  kind: "booking",
  bookingId: "booking-soon",
  sessionId: "session-soon",
  classTypeName: "Mat Pilates",
  trainerName: "Daniela Ortiz",
  branchName: "Urubó",
  ...facts(new Date(Date.now() + hour)),
};
const alternative = {
  id: "session-alt",
  branchId: "branch-centro",
  classTypeId: "class-reformer",
  trainerStaffMemberId: "trainer-1",
  classTypeName: "Reformer Pilates",
  trainerName: "Emma Vargas",
  ...facts(new Date(Date.now() + 3 * hour)),
  capacity: 12,
  bookedCount: 4,
  availableSeats: 8,
  waitlistCount: 0,
};

// MOB-048: 06's option is the shared Session card: the spaced time over the
// Lora title, then the Trainer after the person icon and the seat pill under
// the rule; no chevron, and a 2px Palo de rosa border once selected.
describe("Client reschedule option card", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  async function openRescheduleScreen(alternatives: unknown[], others: unknown[] = []) {
    // The Booking's own civil day, not today's: within an hour of midnight in
    // Bolivia the Booking already falls on tomorrow.
    const { from, until } = civilDateRange(boliviaCivilDate(new Date(insideWindow.startsAt)));
    const screen = await render(
      <App
        runtime={createClientRuntime(
          routeFetcher({
            "/api/v1/clients/current": () => jsonResponse(profile),
            "/api/v1/clients/current/subscription": () => jsonResponse(active),
            "/api/v1/bookings": () => jsonResponse([insideWindow, ...others]),
            "/api/v1/branches": () =>
              jsonResponse([{ id: "branch-centro", name: "Centro", address: "Calle 1" }]),
            [`/api/v1/sessions?branchId=branch-centro&from=${encodeURIComponent(from)}&until=${encodeURIComponent(until)}&limit=100`]:
              () => jsonResponse(alternatives),
            "/api/v1/bookings/booking-soon/reschedule": () => {
              throw new TypeError("Network request failed");
            },
          }),
        )}
      />,
    );
    await waitFor(
      () => {
        expect(screen.getByRole("tab", { name: /^Mis reservas$/ })).toBeOnTheScreen();
      },
      { timeout: 10_000 },
    );
    await fireEvent.press(screen.getByRole("tab", { name: /^Mis reservas$/ }));
    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Reprogramar" })).toBeOnTheScreen();
    });
    await fireEvent.press(screen.getByRole("button", { name: "Reprogramar" }));
    return screen;
  }

  async function openReschedule() {
    const screen = await openRescheduleScreen([alternative]);
    await waitFor(() => {
      expect(screen.getByRole("button", { name: /^Reformer Pilates \d/ })).toBeOnTheScreen();
    });
    // Mis reservas stays mounted under 06 with its own Trainer line, so the
    // assertions stay inside the option card.
    const button = screen.getByRole("button", { name: /^Reformer Pilates \d/ });
    return { button, card: within(button), screen };
  }

  // Owner, 2026-12-22: moving a class needs a connection, and says so when it is lost.
  it("says to check the connection when the change never reaches the server", async () => {
    const { button, screen } = await openReschedule();
    await fireEvent.press(button);
    await fireEvent.press(screen.getByRole("button", { name: "Confirmar cambio" }));

    expect(
      await screen.findByText(
        "No pudimos reprogramar la reserva. Revisa tu conexión e inténtalo otra vez.",
      ),
    ).toBeOnTheScreen();
  });

  // Tester iPad 2c: a class she already holds a booking for is no place to move to.
  it("leaves out the classes she is already booked into", async () => {
    const booked = {
      ...alternative,
      id: "session-booked",
      classTypeName: "Barre Fit",
      ...facts(new Date(Date.now() + 4 * hour)),
    };
    const screen = await openRescheduleScreen(
      [alternative, booked],
      [
        {
          ...insideWindow,
          bookingId: "booking-barre",
          sessionId: "session-booked",
          classTypeName: "Barre Fit",
          ...facts(new Date(Date.now() + 4 * hour)),
        },
      ],
    );

    const options = await screen.findByTestId("reschedule-options");
    await waitFor(() => {
      expect(
        within(options).getByRole("button", { name: /^Reformer Pilates \d/ }),
      ).toBeOnTheScreen();
    });
    expect(within(options).queryByRole("button", { name: /^Barre Fit/ })).toBeNull();
  });

  // C06b/06Tb: with no other class that day, the side drawing in its 148 pt disc.
  it("draws the empty day with the side figure", async () => {
    const screen = await openRescheduleScreen([]);

    expect(await screen.findByText(/^No hay otras clases/)).toBeOnTheScreen();
    expect(screen.getByTestId("state-screen-illustration")).toHaveStyle({
      height: 168,
      width: 240,
    });
    expect(
      screen.queryByTestId("state-screen-icon-calendar", { includeHiddenElements: true }),
    ).toBeNull();
  });

  // C06 in Rosa Emma: the options are rows of one white card, the class
  // type's bar, the start in `cifra` (Lora 24) and «Trainer · N de M lugares» under the
  // class, with a radio at the end.
  it("draws the option as a class row of the card with its radio", async () => {
    const { button, card, screen } = await openReschedule();

    expect(screen.getByTestId("reschedule-options")).toHaveStyle({
      backgroundColor: "transparent",
      borderRadius: 0,
    });
    expect(button).toHaveStyle({ minHeight: 64 });
    // Redesign C06: the class drawing, the hour first in Lora 18, the free places in words.
    expect(card.getByTestId("class-thumb")).toBeOnTheScreen();
    expect(card.getByText(/^\d\d:\d\d$/)).toHaveStyle({
      fontFamily: "FiraSans_600SemiBold",
      fontSize: 20,
    });
    expect(card.getByText("Reformer Pilates")).toHaveStyle({ fontSize: 14 });
    expect(card.getByText("Emma Vargas · 8 lugares")).toHaveStyle({
      color: "#4A4A4A",
      fontSize: 14,
    });
    // C06 (audit CD-19): an unselected mark is rosa 500.
    expect(card.getByTestId("reschedule-radio")).toHaveStyle({ borderColor: "#93615D" });
  });

  // Redesign (lote 3): the chosen option is a filled rosa profundo row with a white mark.
  it("fills the selected option in rosa profundo with a white mark", async () => {
    const { button, screen } = await openReschedule();

    await fireEvent.press(button);
    await waitFor(() => {
      expect(screen.getByRole("button", { name: /^Reformer Pilates \d/ })).toHaveProp(
        "accessibilityState",
        { selected: true },
      );
    });
    expect(screen.getByRole("button", { name: /^Reformer Pilates \d/ })).toHaveStyle({
      backgroundColor: "#93615D",
      borderRadius: 16,
    });
    expect(screen.getByTestId("reschedule-radio")).toHaveStyle({ backgroundColor: "#FFFDFA" });
    // Round 2 (C06): no «Tu lugar de las … se libera» line above the button.
    expect(screen.queryByText(/se libera al confirmar$/)).toBeNull();
  });

  // Round 2 (C06): the booking's line is the trainer and the length, the time
  // already being in its title.
  it("writes the current booking as «Daniela Ortiz · 50 min»", async () => {
    const { screen } = await openReschedule();

    const current = within(screen.getByTestId("reschedule-current"));
    expect(current.getByText("Daniela Ortiz · 50 min")).toBeOnTheScreen();
    expect(current.queryByText(/ – /)).toBeNull();
  });

  // Round 2 (C06b, 06Tb): no other class ends the flow with «Listo».
  it("offers «Listo» when there is no other class", async () => {
    const screen = await openRescheduleScreen([]);

    expect(await screen.findByRole("button", { name: "Listo" })).toBeOnTheScreen();
    expect(screen.queryByText("Volver a mis reservas")).toBeNull();
  });
});
