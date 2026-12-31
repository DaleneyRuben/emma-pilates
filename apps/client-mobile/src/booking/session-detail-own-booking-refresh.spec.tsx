import { act, cleanup, fireEvent, waitFor } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";

import { jsonResponse } from "../test-support";
import { detail, endsAt, openDetail, startsAt } from "./session-detail-test-support";

jest.setTimeout(20_000);

const thisClass = {
  relation: "this_class",
  bookingId: "booking-1",
  classTypeName: "Reformer Pilates",
  startsAt: startsAt.toISOString(),
  endsAt: endsAt.toISOString(),
};
const overlapping = { ...thisClass, relation: "overlapping", bookingId: "booking-2" };

// Review of walkthrough n.º 1: a booking changed elsewhere never leaves the
// class detail showing the old footer.
describe("Client Session detail keeping her own Booking current", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  it("reads her booking again when she comes back from Mis reservas", async () => {
    let yourBooking: typeof overlapping | null = overlapping;
    const { screen } = await openDetail({
      "/api/v1/sessions/session-1": () => jsonResponse({ ...detail(3), yourBooking }),
      "/api/v1/bookings": () => jsonResponse([]),
    });
    await fireEvent.press(await screen.findByRole("button", { name: "Ver esa reserva" }));
    await waitFor(() => expect(screen.getByText("Aún no tienes reservas")).toBeOnTheScreen());
    // She cancelled that other class meanwhile.
    yourBooking = null;
    await fireEvent.press(screen.getByRole("tab", { name: /^Reservar$/ }));

    // Leaving Reservar closed the detail; opening the class reads it again.
    await fireEvent.press(await screen.findByRole("button", { name: /^Reformer Pilates \d/ }));
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Reservar esta clase" })).toBeEnabled(),
    );
    expect(screen.queryByText("Ver esa reserva")).toBeNull();
  });

  it("says why the studio refused the cancellation", async () => {
    const { screen } = await openDetail({
      "/api/v1/sessions/session-1": () => jsonResponse({ ...detail(3), yourBooking: thisClass }),
      "DELETE /api/v1/bookings/booking-1": () =>
        jsonResponse({ code: "session_already_started", detail: "started" }, 409),
    });

    await fireEvent.press(await screen.findByRole("button", { name: "Cancelar reserva" }));
    await fireEvent.press(await screen.findByRole("button", { name: "Sí, cancelar reserva" }));

    // C04p6: the refusal under the action is the 13 pt secundario line.
    expect(await screen.findByText("La clase ya empezó: ya no se puede cancelar.")).toHaveStyle({
      color: "#A04640",
      fontSize: 14,
    });
    expect(screen.getByRole("button", { name: "Cancelar reserva" })).toBeOnTheScreen();
  });

  // Review: two taps in the same frame both saw «busy» still false and sent
  // two cancellations; a ref lets only the first through.
  it("cancels once however fast «Sí, cancelar reserva» is tapped", async () => {
    let deletes = 0;
    const { screen } = await openDetail({
      "/api/v1/sessions/session-1": () => jsonResponse({ ...detail(3), yourBooking: thisClass }),
      "DELETE /api/v1/bookings/booking-1": () => {
        deletes += 1;
        return new Response(null, { status: 204 });
      },
    });
    await fireEvent.press(await screen.findByRole("button", { name: "Cancelar reserva" }));
    const confirm = await screen.findByRole("button", { name: "Sí, cancelar reserva" });

    await act(async () => {
      confirm.props.onClick();
      confirm.props.onClick();
    });

    await waitFor(() => expect(deletes).toBeGreaterThan(0));
    expect(deletes).toBe(1);
  });

  // V02-17: the first try got through and its answer was lost, so the server
  // no longer finds a booking to cancel.
  it.each([
    ["booking_access_denied", 403],
    ["booking_not_cancellable", 409],
  ])("shows as done a cancellation that was already done (%s)", async (code, status) => {
    let cancelled = false;
    const { screen } = await openDetail({
      "/api/v1/sessions/session-1": () =>
        jsonResponse({ ...detail(3), yourBooking: cancelled ? null : thisClass }),
      "DELETE /api/v1/bookings/booking-1": () => {
        cancelled = true;
        return jsonResponse({ code, status }, status);
      },
    });

    await fireEvent.press(await screen.findByRole("button", { name: "Cancelar reserva" }));
    await fireEvent.press(await screen.findByRole("button", { name: "Sí, cancelar reserva" }));

    expect(await screen.findByRole("button", { name: "Reservar esta clase" })).toBeEnabled();
    expect(screen.queryByText(/Inténtalo de nuevo/)).toBeNull();
    expect(screen.queryByRole("button", { name: "Cancelar reserva" })).toBeNull();
  });
});
