import { cleanup, fireEvent, waitFor, within } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";

import { jsonResponse } from "../test-support";
import {
  at,
  baseRoutes,
  cancellable,
  facts,
  hour,
  openMyBookings,
  waitlisted,
} from "./my-bookings-fixtures";

jest.setTimeout(20_000);

const other = {
  ...cancellable,
  bookingId: "booking-other",
  sessionId: "session-other",
  classTypeName: "Mat Pilates",
  ...facts(at(40 * hour)),
};
const cancelFailed = "No pudimos cancelar la reserva. Revisa tu conexión e inténtalo otra vez.";
const leaveFailed =
  "No pudimos sacarte de la lista de espera. Revisa tu conexión e inténtalo otra vez.";
type Item = { bookingId?: string; sessionId: string; waitlistEntryId?: string };

/** The server does what it was asked, and the phone never hears the answer. */
function server(items: Item[], { readsAfter = true } = {}) {
  const state = { items, readable: true };
  const lose = (next: (now: Item[]) => Item[]) => () => {
    state.items = next(state.items);
    state.readable = readsAfter;
    throw new TypeError("Network request failed");
  };
  const routes = {
    ...baseRoutes(() => state.items),
    "/api/v1/bookings": () => {
      if (!state.readable) throw new TypeError("Network request failed");
      return jsonResponse(state.items);
    },
    "DELETE /api/v1/bookings/booking-far": lose((now) =>
      now.filter((one) => one.bookingId !== "booking-far"),
    ),
    "DELETE /api/v1/waitlist-entries/entry-1": lose((now) =>
      now.filter((one) => one.waitlistEntryId !== "entry-1"),
    ),
  };
  return { lose, routes, state };
}

type Screen = Awaited<ReturnType<typeof openMyBookings>>;
async function cancelFirst(screen: Screen) {
  const hero = within(await screen.findByTestId("bookings-next-class"));
  await fireEvent.press(hero.getByRole("button", { name: "Cancelar reserva" }));
  await fireEvent.press(await screen.findByTestId("booking-cancel-confirm"));
}
async function leaveList(screen: Screen) {
  await fireEvent.press(await screen.findByRole("button", { name: "Salir de la lista de espera" }));
  await fireEvent.press(await screen.findByTestId("booking-leave-confirm"));
}

// Test 304 B (device walk, 2026-12-31): «inténtalo otra vez» stood over
// another class, so following it cancelled the wrong one.
describe("Mis reservas when the answer is lost on the way", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  it("says the booking is cancelled once her list no longer has it", async () => {
    const { routes } = server([cancellable, other]);
    const screen = await openMyBookings(routes);

    await cancelFirst(screen);

    expect(await screen.findByText("Reserva cancelada")).toBeOnTheScreen();
    expect(screen.queryByText(cancelFailed)).toBeNull();
    expect(
      within(screen.getByTestId("bookings-next-class")).getByText("Mat Pilates"),
    ).toBeOnTheScreen();
    // Nobody said the class came back.
    expect(screen.queryByText(/La clase volvió a tu plan/)).toBeNull();
  });

  it("keeps the failure while the booking is listed, until a later read drops it", async () => {
    const { routes, state } = server([cancellable, other], { readsAfter: false });
    const screen = await openMyBookings(routes);

    await cancelFirst(screen);
    expect(await screen.findByText(cancelFailed)).toBeOnTheScreen();
    expect(
      within(screen.getByTestId("bookings-next-class")).getByText("Reformer Pilates"),
    ).toBeOnTheScreen();

    state.readable = true;
    await fireEvent.press(screen.getByRole("tab", { name: /^Perfil$/ }));
    await fireEvent.press(screen.getByRole("tab", { name: /^Mis reservas$/ }));

    await waitFor(() => expect(screen.queryByText(cancelFailed)).toBeNull());
    expect(
      within(screen.getByTestId("bookings-next-class")).getByText("Mat Pilates"),
    ).toBeOnTheScreen();
  });

  it("says she left the waitlist once her list no longer has it", async () => {
    const { routes } = server([cancellable, waitlisted]);
    const screen = await openMyBookings(routes);

    await leaveList(screen);

    expect(await screen.findByText("Saliste de la lista de espera")).toBeOnTheScreen();
    expect(screen.queryByText(leaveFailed)).toBeNull();
  });

  it("says the place is hers when the entry she was leaving became a booking", async () => {
    const { lose, routes } = server([cancellable, waitlisted]);
    routes["DELETE /api/v1/waitlist-entries/entry-1"] = lose(() => [
      cancellable,
      { ...waitlisted, bookingId: "booking-new", kind: "booking", waitlistEntryId: undefined },
    ]);
    const screen = await openMyBookings(routes);

    await leaveList(screen);

    expect(await screen.findByTestId("bookings-place-notice")).toBeOnTheScreen();
    expect(screen.queryByText("Saliste de la lista de espera")).toBeNull();
    expect(screen.queryByText(leaveFailed)).toBeNull();
  });
});
