import { cleanup, fireEvent } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";

import { jsonResponse } from "../test-support";
import { baseRoutes, cancellable, openMyBookings, waitlisted } from "./my-bookings-fixtures";

jest.setTimeout(20_000);

const refused = (code: string, status: number) => jsonResponse({ code, status }, status);

// Only a failure a retry can fix asks for one (follow-up 337i): what was
// already done is shown as it is now.
describe("Mis reservas when the server had already done it", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  // V02-17: the first try got through and its answer was lost.
  it("says «Reserva cancelada» for a booking that was already cancelled", async () => {
    let upcoming: unknown[] = [cancellable];
    const screen = await openMyBookings({
      ...baseRoutes(() => upcoming),
      "DELETE /api/v1/bookings/booking-far": () => {
        upcoming = [];
        return refused("booking_access_denied", 403);
      },
    });
    await fireEvent.press(await screen.findByRole("button", { name: "Cancelar reserva" }));
    await fireEvent.press(screen.getByRole("button", { name: "Sí, cancelar reserva" }));

    expect(await screen.findByText("Reserva cancelada")).toBeOnTheScreen();
    // It may have been moved to another day, with its class still spent.
    expect(screen.queryByText(/La clase volvió a/)).toBeNull();
    expect(screen.getByText("Aún no tienes reservas")).toBeOnTheScreen();
    expect(screen.queryByTestId("bookings-failure")).toBeNull();
  });

  const leaveClosedEntry = async (after: unknown[]) => {
    let upcoming: unknown[] = [waitlisted];
    const screen = await openMyBookings({
      ...baseRoutes(() => upcoming),
      "DELETE /api/v1/waitlist-entries/entry-1": () => {
        upcoming = after;
        return refused("waitlist_entry_not_active", 409);
      },
    });
    await fireEvent.press(
      await screen.findByRole("button", { name: "Salir de la lista de espera" }),
    );
    await fireEvent.press(await screen.findByRole("button", { name: "Sí, salir de la lista" }));
    return screen;
  };

  // V02-08: a place freed up meanwhile, and it is hers.
  it("says she has her place, and shows the booking, when she was promoted", async () => {
    const screen = await leaveClosedEntry([
      { ...cancellable, bookingId: "booking-new", sessionId: waitlisted.sessionId },
    ]);

    expect(await screen.findByText("Ya tienes una reserva en esta clase.")).not.toHaveStyle({
      color: "#A04640",
    });
    expect(screen.getByTestId("bookings-next-class")).toBeOnTheScreen();
    expect(screen.queryByText(/Inténtalo de nuevo/)).toBeNull();
  });

  it("only drops the entry when it was closed without a place", async () => {
    const screen = await leaveClosedEntry([]);

    expect(await screen.findByText("Aún no tienes reservas")).toBeOnTheScreen();
    expect(screen.queryByText(/Inténtalo de nuevo/)).toBeNull();
    expect(screen.queryByText("Ya tienes una reserva en esta clase.")).toBeNull();
  });
});
