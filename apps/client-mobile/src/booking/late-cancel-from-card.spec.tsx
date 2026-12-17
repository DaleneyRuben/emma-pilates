import { cleanup, fireEvent, waitFor, within } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";

import { jsonResponse } from "../test-support";
import { baseRoutes, insideWindow, openMyBookings } from "./my-bookings-fixtures";

jest.setTimeout(20_000);

const session = {
  id: "session-soon",
  branch: { id: "branch-urubo", name: "Urubó", address: "Av. Principal 1" },
  classType: { id: "class-mat", name: "Mat Pilates", description: "", durationMinutes: 50 },
  trainerName: "Daniela Ortiz",
  startsAt: insideWindow.startsAt,
  endsAt: insideWindow.endsAt,
  capacity: 12,
  bookedCount: 6,
  availableSeats: 6,
  waitlistCount: 0,
  yourBooking: {
    relation: "this_class",
    bookingId: "booking-soon",
    sessionId: "session-soon",
    classTypeName: "Mat Pilates",
    startsAt: insideWindow.startsAt,
  },
};

// AFT-017a (owner, 2026-12-16): past the deadline, «Cancelar reserva» on the
// class card opens the late-cancel sheet by itself, not only the class detail.
describe("Cancelling a class past the deadline from Mis reservas", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  it("opens the class with the late-cancel sheet already up", async () => {
    const cancelled = jest.fn();
    const screen = await openMyBookings({
      ...baseRoutes(() => [insideWindow]),
      "/api/v1/sessions/session-soon": () => jsonResponse(session),
      "DELETE /api/v1/bookings/booking-soon": () => {
        cancelled();
        return new Response(null, { status: 204 });
      },
    });
    const hero = within(await screen.findByTestId("bookings-next-class"));

    await fireEvent.press(hero.getByRole("button", { name: "Cancelar reserva" }));

    const sheet = within(await screen.findByTestId("session-late-cancel-sheet"));
    expect(sheet.getByText("Faltan menos de 2 h 30: se descuenta de tu plan.")).toBeOnTheScreen();
    await fireEvent.press(sheet.getByRole("button", { name: "Cancelar y descontar la clase" }));
    await waitFor(() => expect(cancelled).toHaveBeenCalledTimes(1));
  });

  it("leaves the sheet closed once she dismisses it", async () => {
    const screen = await openMyBookings({
      ...baseRoutes(() => [insideWindow]),
      "/api/v1/sessions/session-soon": () => jsonResponse(session),
    });
    const hero = within(await screen.findByTestId("bookings-next-class"));
    await fireEvent.press(hero.getByRole("button", { name: "Cancelar reserva" }));
    const sheet = within(await screen.findByTestId("session-late-cancel-sheet"));

    await fireEvent.press(sheet.getByRole("button", { name: "Cerrar" }));

    await waitFor(() => expect(screen.queryByTestId("session-late-cancel-sheet")).toBeNull());
    expect(
      within(screen.getByTestId("session-footer")).getByRole("button", {
        name: "Cancelar reserva",
      }),
    ).toBeOnTheScreen();
  });
});
