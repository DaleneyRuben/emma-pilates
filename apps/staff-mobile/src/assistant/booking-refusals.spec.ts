import { AssistantApiError } from "./assistant-api";
import { bookingRefusal, bookingRefusalOf } from "./booking-refusals";

// Redesign round 2 (E-R boards): the refusals read short, on the class she is booking.
describe("bookingRefusal", () => {
  it("says the class is already hers, or that she already waits for it", () => {
    expect(bookingRefusal("active_booking_exists")).toBe("Ya tiene esta clase reservada.");
    expect(bookingRefusal("active_waitlist_entry_exists")).toBe("Ya está en la lista de espera.");
  });

  it("keeps the other refusals", () => {
    expect(bookingRefusal("booking_overlap")).toBe("La clienta ya tiene una reserva a esa hora.");
    expect(bookingRefusal("no_eligible_subscription")).toBe(
      "La clienta no tiene clases disponibles en su plan.",
    );
    expect(bookingRefusal("booking_access_denied")).toBe("Solo puedes reservar en tus sucursales.");
    expect(bookingRefusal("booking_window_exceeded")).toBe(
      "Esa clase todavía no abre para reservar.",
    );
  });

  // Audit V02-05 and V02-06: the rule that stopped her, not «tus sucursales».
  it("names a closed waitlist and the day her Plan ends", () => {
    expect(bookingRefusal("waitlist_closed")).toBe("La lista de espera ya está cerrada.");
    const ends = "No eligible Subscription: the Plan ends on 2026-11-27";
    expect(bookingRefusalOf(new AssistantApiError(409, "no_eligible_subscription", 0, ends))).toBe(
      "Su plan termina el vie 27 nov.",
    );
  });

  it("has nothing for a code it does not know", () => {
    expect(bookingRefusal("something_else")).toBeUndefined();
    expect(bookingRefusal(null)).toBeUndefined();
  });
});
