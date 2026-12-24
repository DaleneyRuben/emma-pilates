import type { ClientSubscriptionDto, UpcomingBookingDto } from "@pilates/api-contracts";

import { guestClassState } from "./guest-class";

const now = new Date("2026-11-27T12:00:00.000Z");
const ahead = "2026-11-28T14:00:00.000Z";
const view = (usedClassStartsAt: string | null) =>
  ({ subscription: { guestPass: { usedClassStartsAt } } }) as ClientSubscriptionDto;
const read = (...items: Partial<UpcomingBookingDto>[]) => ({
  data: { data: items as UpcomingBookingDto[], status: 200 },
  fetchStatus: "idle",
  isError: false,
});
const none = { data: undefined, fetchStatus: "fetching", isError: false };

describe("guestClassState", () => {
  it("needs no bookings for a class unused or over", () => {
    expect(guestClassState(view(null), none, now)).toBe("settled");
    expect(guestClassState(view("2026-11-26T14:00:00.000Z"), none, now)).toBe("settled");
  });

  it("is booked only while she holds that class", () => {
    expect(
      guestClassState(
        view(ahead),
        read({ kind: "booking", startsAt: "2026-11-28T10:00:00-04:00" }),
        now,
      ),
    ).toBe("booked");
    expect(guestClassState(view(ahead), read(), now)).toBe("settled");
    // Another class of the Plan she bought, or a place in that one's line.
    expect(
      guestClassState(
        view(ahead),
        read(
          { kind: "booking", startsAt: "2026-12-02T14:00:00.000Z" },
          { kind: "waitlist" as UpcomingBookingDto["kind"], startsAt: ahead },
        ),
        now,
      ),
    ).toBe("settled");
  });

  it("waits for her bookings, and says when they cannot be read", () => {
    expect(guestClassState(view(ahead), none, now)).toBe("loading");
    expect(guestClassState(view(ahead), { ...none, isError: true }, now)).toBe("unread");
    // A refusal (4xx) is an answer for the query, not an error.
    const refused = { ...none, data: { data: [], status: 404 }, fetchStatus: "idle" };
    expect(guestClassState(view(ahead), refused, now)).toBe("unread");
    // With no connection the first read is paused: nothing is on its way.
    expect(guestClassState(view(ahead), { ...none, fetchStatus: "paused" }, now)).toBe("unread");
    // The last answer saved still counts.
    const saved = { ...read({ kind: "booking", startsAt: ahead }), isError: true };
    expect(guestClassState(view(ahead), saved, now)).toBe("booked");
  });
});
