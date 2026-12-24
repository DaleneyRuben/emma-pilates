import type { ClientSubscriptionDto, UpcomingBookingDto } from "@pilates/api-contracts";

import { guestClassState as stateOf } from "./guest-class";

const now = new Date("2026-11-27T12:00:00.000Z");
const ahead = "2026-11-28T14:00:00.000Z";
// Her Plan was read at 1,000 and, unless a test says so, her bookings after it.
const guestClassState = (
  view: Parameters<typeof stateOf>[0],
  bookings: Parameters<typeof stateOf>[1],
  at: Date,
) => stateOf(view, bookings, at, 1_000);
const view = (usedClassStartsAt: string | null) =>
  ({ subscription: { guestPass: { usedClassStartsAt } } }) as ClientSubscriptionDto;
const read = (...items: Partial<UpcomingBookingDto>[]) => ({
  data: { data: items as UpcomingBookingDto[], status: 200 },
  dataUpdatedAt: 2_000,
  fetchStatus: "idle",
  isError: false,
  isFetched: true,
});
const none = {
  data: undefined,
  dataUpdatedAt: 0,
  fetchStatus: "fetching",
  isError: false,
  isFetched: false,
};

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
    expect(
      guestClassState(
        view(ahead),
        { ...none, fetchStatus: "idle", isError: true, isFetched: true },
        now,
      ),
    ).toBe("unread");
    // A refusal (4xx) is an answer for the query, not an error.
    const refused = { ...none, data: { data: [], status: 404 }, fetchStatus: "idle" };
    expect(guestClassState(view(ahead), refused, now)).toBe("unread");
    // With no connection the first read is paused: nothing is on its way.
    expect(guestClassState(view(ahead), { ...none, fetchStatus: "paused" }, now)).toBe("unread");
    // The last answer saved still counts.
    const saved = { ...read({ kind: "booking", startsAt: ahead }), isError: true };
    expect(guestClassState(view(ahead), saved, now)).toBe("booked");
  });

  // Asking again clears the error, and Inicio must not turn into its loading shape.
  it("stays unread while it asks again for bookings never read", () => {
    expect(guestClassState(view(ahead), { ...none, isFetched: true }, now)).toBe("unread");
  });

  describe("with a saved list that does not name the class", () => {
    const other = read({ kind: "booking", startsAt: "2026-12-02T14:00:00.000Z" });

    it("does not say it was used when that list cannot be read again", () => {
      expect(guestClassState(view(ahead), { ...other, isError: true }, now)).toBe("unread");
      expect(guestClassState(view(ahead), { ...other, fetchStatus: "paused" }, now)).toBe("unread");
    });

    it.each([500, 1_000])("waits for one no newer than the Plan (%i)", (dataUpdatedAt) => {
      const older = { ...other, dataUpdatedAt, fetchStatus: "fetching" };
      expect(guestClassState(view(ahead), older, now)).toBe("loading");
    });

    it("says it was used from a list newer than the Plan, also while it is read again", () => {
      expect(guestClassState(view(ahead), other, now)).toBe("settled");
      expect(guestClassState(view(ahead), { ...other, fetchStatus: "fetching" }, now)).toBe(
        "settled",
      );
    });
  });
});
