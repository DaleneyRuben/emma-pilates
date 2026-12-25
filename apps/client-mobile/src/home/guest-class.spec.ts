import type { ClientSubscriptionDto, UpcomingBookingDto } from "@pilates/api-contracts";
import { renderHook } from "@testing-library/react-native";

import { guestClassState as stateOf, useGuestClassState, withHeldGuestClass } from "./guest-class";

const now = new Date("2026-11-27T12:00:00.000Z");
const ahead = "2026-11-28T14:00:00.000Z";
// Her Plan was read at 1,000 and, unless a test says so, her bookings after it.
const guestClassState = (
  view: Parameters<typeof stateOf>[0],
  bookings: Parameters<typeof stateOf>[1],
  at: Date,
) => stateOf(view, bookings, at, 1_000);
const view = (usedClassStartsAt: string | null) =>
  ({ subscription: { guestPass: { usedClassStartsAt }, id: "pass" } }) as ClientSubscriptionDto;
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

  // Moved to another hour: her bookings may arrive before the Plan that names the new one.
  it("is booked by her Pass's own booking at another hour", () => {
    const moved = { kind: "booking", startsAt: "2026-11-29T14:00:00.000Z" } as const;
    expect(guestClassState(view(ahead), read({ ...moved, subscriptionId: "pass" }), now)).toBe(
      "booked",
    );
    expect(guestClassState(view(ahead), read({ ...moved, subscriptionId: "plan" }), now)).toBe(
      "settled",
    );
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

describe("useGuestClassState", () => {
  const later = "2099-11-28T14:00:00.000Z";
  const another = "2099-11-29T14:00:00.000Z";
  const asking = { ...read(), dataUpdatedAt: 500, fetchStatus: "fetching" };
  const open = (startsAt: string | null, bookings: Parameters<typeof stateOf>[1]) =>
    renderHook(
      (props: { bookings: Parameters<typeof stateOf>[1]; startsAt: string | null }) =>
        useGuestClassState(view(props.startsAt), props.bookings, 1_000),
      { initialProps: { bookings, startsAt } },
    );

  it("keeps a class cancelled too late as used while its bookings are read again", async () => {
    const { rerender, result } = await open(later, read());
    expect(result.current).toBe("settled");

    await rerender({ bookings: asking, startsAt: later });
    expect(result.current).toBe("settled");
    // Again, and a failure still says so.
    await rerender({ bookings: asking, startsAt: later });
    expect(result.current).toBe("settled");
    await rerender({ bookings: { ...asking, isError: true }, startsAt: later });
    expect(result.current).toBe("unread");
  });

  it("waits for a class it never settled", async () => {
    const { rerender, result } = await open(null, read());
    await rerender({ bookings: asking, startsAt: later });
    expect(result.current).toBe("loading");

    await rerender({ bookings: read(), startsAt: later });
    expect(result.current).toBe("settled");
    await rerender({ bookings: asking, startsAt: another });
    expect(result.current).toBe("loading");
  });

  it("forgets it once the Pass is free again", async () => {
    const { rerender, result } = await open(later, read());
    await rerender({ bookings: read(), startsAt: null });
    await rerender({ bookings: asking, startsAt: later });
    expect(result.current).toBe("loading");
  });
});

describe("withHeldGuestClass", () => {
  const other = "2026-11-30T14:00:00.000Z";
  const time = (...items: Partial<UpcomingBookingDto>[]) =>
    withHeldGuestClass(view(ahead), read(...items)).subscription?.guestPass?.usedClassStartsAt;

  it("names the class her Pass's booking is for, not the one the Pass kept", () => {
    expect(time({ kind: "booking", startsAt: other, subscriptionId: "pass" })).toBe(other);
  });

  it("keeps the Pass's own class while she holds it, or with no booking of the Pass", () => {
    expect(
      time(
        { kind: "booking", startsAt: ahead, subscriptionId: "pass" },
        { kind: "booking", startsAt: other, subscriptionId: "pass" },
      ),
    ).toBe(ahead);
    expect(time({ kind: "booking", startsAt: other, subscriptionId: "plan" })).toBe(ahead);
    expect(time()).toBe(ahead);
  });

  it("leaves a Pass unused as it is", () => {
    const unused = view(null);
    expect(withHeldGuestClass(unused, read())).toBe(unused);
  });
});
