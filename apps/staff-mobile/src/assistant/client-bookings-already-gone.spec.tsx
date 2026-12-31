import { act, cleanup, fireEvent, within } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";

import { jsonResponse } from "../test-support";
import {
  assistantRoutes,
  farBooking,
  openLucia,
  soonBooking,
  waitlistEntry,
} from "./assistant-fixtures";

jest.setTimeout(20_000);

const cancelFailed = "No pudimos cancelar la reserva. Inténtalo de nuevo.";
const leaveFailed = "No pudimos sacar a la clienta de la lista de espera. Inténtalo de nuevo.";
const waiting = { ...waitlistEntry, actionable: true };
const listPath = "/api/v1/assistant/clients/client-lucia/bookings";

type Item = { sessionId: string };
type Answer = (take: () => void) => Response;

const denied: Answer = () => jsonResponse({ code: "booking_access_denied", status: 403 }, 403);

/** Her Bookings, whose server drops the item once it is `take`n. */
async function openBookings(path: string, item: Item, answer: Answer, before: Item[] = []) {
  let items: Item[] = [farBooking, soonBooking, waiting];
  const take = () => {
    items = [...before, ...items.filter((other) => other !== item)];
  };
  const screen = await openLucia({
    ...assistantRoutes(),
    [listPath]: () => jsonResponse(items),
    [path]: () => answer(take),
  });
  await fireEvent.press(screen.getByTestId("client-overview-bookings"));
  await screen.findByTestId("booking-booking-far");
  return { screen, take };
}

type Screen = Awaited<ReturnType<typeof openBookings>>["screen"];
const settle = () => act(async () => new Promise((done) => setTimeout(done, 300)));
const cancel = async (screen: Screen, id: string) => {
  await fireEvent.press(screen.getByTestId(`booking-cancel-${id}`));
  const sheet = within(await screen.findByTestId("assistant-cancel-booking-sheet"));
  await fireEvent.press(sheet.getByRole("button", { name: /^Sí, cancelar/ }));
  await settle();
};
const leave = async (screen: Screen) => {
  await fireEvent.press(screen.getByRole("button", { name: "Salir de la lista" }));
  await settle();
};

// V02-17: what was asked for is already so once her Bookings, read again, no longer have it.
describe("a Client's booking that was already cancelled", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  const cancellations = [
    ["booking-far", "DELETE /api/v1/bookings/booking-far", farBooking],
    ["booking-soon", "POST /api/v1/bookings/booking-soon/late-cancellation", soonBooking],
  ] as const;

  it.each(cancellations)("is cancelled when the server says so (%s)", async (id, path, item) => {
    const { screen, take } = await openBookings(path, item, denied);
    take();
    await cancel(screen, id);
    expect(screen.getByText("Reserva cancelada")).toBeOnTheScreen();
    // It may have been moved to another day, with its class still spent.
    expect(screen.queryByText(/La clase volvió a/)).toBeNull();
    expect(screen.queryByText(cancelFailed)).toBeNull();
  });

  it.each(cancellations)(
    "is cancelled when only the answer was lost (%s)",
    async (id, path, item) => {
      const { screen } = await openBookings(path, item, (take) => {
        take();
        throw new TypeError("Network request failed");
      });
      await cancel(screen, id);
      expect(screen.getByText("Reserva cancelada")).toBeOnTheScreen();
      expect(screen.queryByText(cancelFailed)).toBeNull();
    },
  );

  it("asks to try again while it is still among her Bookings", async () => {
    const answers = [denied, () => jsonResponse({ code: "internal_error", status: 500 }, 500)];
    const { screen } = await openBookings(
      "DELETE /api/v1/bookings/booking-far",
      farBooking,
      (take) => answers.shift()!(take),
    );
    while (answers.length > 0) {
      await cancel(screen, "booking-far");
      expect(screen.getByText(cancelFailed)).toBeOnTheScreen();
      expect(screen.queryByText("Reserva cancelada")).toBeNull();
    }
  });

  it("says nothing failed when she had already left the waitlist", async () => {
    const { screen, take } = await openBookings(
      "DELETE /api/v1/waitlist-entries/entry-1",
      waiting,
      () => jsonResponse({ code: "waitlist_entry_not_active", status: 409 }, 409),
    );
    take();
    await leave(screen);
    expect(screen.queryByTestId("booking-entry-1")).toBeNull();
    expect(screen.queryByText(leaveFailed)).toBeNull();
  });

  it("says it failed when she got the place meanwhile", async () => {
    const { screen, take } = await openBookings(
      "DELETE /api/v1/waitlist-entries/entry-1",
      waiting,
      denied,
      [{ ...farBooking, bookingId: "booking-promoted", sessionId: waiting.sessionId } as Item],
    );
    take();
    await leave(screen);
    expect(screen.getByText(leaveFailed)).toBeOnTheScreen();
  });
});
