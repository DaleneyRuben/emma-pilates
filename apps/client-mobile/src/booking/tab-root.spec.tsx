import { cleanup, fireEvent, waitFor } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";

import { jsonResponse } from "../test-support";
import { detail, endsAt, openDetail, startsAt } from "./session-detail-test-support";

jest.setTimeout(20_000);

// Walkthrough n.º 28 (owner: «es poco intuitivo»): after booking, the
// Reservar tab showed the last class detail instead of the day strip. A tab
// always opens on its own root screen.
describe("The Client tabs", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  it("opens Reservar on the day strip after a booking, not on the class", async () => {
    const { screen } = await openDetail({
      "POST /api/v1/sessions/session-1/bookings": () => jsonResponse({ id: "booking-1" }, 201),
    });

    await fireEvent.press(screen.getByRole("button", { name: "Reservar esta clase" }));
    await waitFor(() => {
      expect(screen.getByText("Reserva confirmada")).toBeOnTheScreen();
    });
    await fireEvent.press(screen.getByRole("tab", { name: /^Reservar$/ }));

    await waitFor(() => {
      expect(screen.getByRole("button", { name: /^Reformer Pilates \d/ })).toBeOnTheScreen();
    });
    expect(screen.queryByText("Sobre la clase")).toBeNull();
  });

  // Item 6 (owner, iPad): «Reservar otra clase» reopened the class just
  // booked, still offering «Reservar esta clase».
  it("lands «Reservar una clase» on the class list after a booking, with the class booked", async () => {
    let yourBooking: object | null = null;
    const { screen } = await openDetail({
      "/api/v1/sessions/session-1": () => jsonResponse({ ...detail(3), yourBooking }),
      "/api/v1/bookings": () => jsonResponse([]),
      "POST /api/v1/sessions/session-1/bookings": () => {
        yourBooking = {
          relation: "this_class",
          bookingId: "booking-1",
          classTypeName: "Reformer Pilates",
          startsAt: startsAt.toISOString(),
          endsAt: endsAt.toISOString(),
        };
        return jsonResponse({ id: "booking-1" }, 201);
      },
    });

    await fireEvent.press(await screen.findByRole("button", { name: "Reservar esta clase" }));
    await fireEvent.press(await screen.findByRole("button", { name: "Reservar una clase" }));

    await fireEvent.press(await screen.findByRole("button", { name: /^Reformer Pilates \d/ }));
    expect(await screen.findByRole("button", { name: "Cancelar reserva" })).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: "Reservar esta clase" })).toBeNull();
  });

  // R3-1: the second press in the same run reopened the class.
  it("lands every «Reservar una clase» on the class list, not only the first", async () => {
    const { screen } = await openDetail({ "/api/v1/bookings": () => jsonResponse([]) });
    await screen.findByText("Sobre la clase");

    for (const round of [1, 2]) {
      await fireEvent.press(screen.getByRole("tab", { name: /^Mis reservas$/ }));
      await fireEvent.press(await screen.findByRole("button", { name: "Reservar una clase" }));
      await waitFor(() => expect(screen.queryByText("Sobre la clase")).toBeNull());
      expect(screen.getByRole("button", { name: /^Reformer Pilates \d/ })).toBeOnTheScreen();
      if (round === 1) {
        await fireEvent.press(screen.getByRole("button", { name: /^Reformer Pilates \d/ }));
        await screen.findByText("Sobre la clase");
      }
    }
  });

  it("reads the booked class again as soon as the booking succeeds", async () => {
    let reads = 0;
    const { screen } = await openDetail({
      "/api/v1/sessions/session-1": () => {
        reads += 1;
        return jsonResponse(detail(3));
      },
      "/api/v1/bookings": () => jsonResponse([]),
      "POST /api/v1/sessions/session-1/bookings": () => jsonResponse({ id: "booking-1" }, 201),
    });
    await screen.findByRole("button", { name: "Reservar esta clase" });
    const before = reads;

    await fireEvent.press(screen.getByRole("button", { name: "Reservar esta clase" }));
    await screen.findByText("Reserva confirmada");

    await waitFor(() => expect(reads).toBeGreaterThan(before));
  });
});
