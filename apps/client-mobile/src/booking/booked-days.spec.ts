import { bookedDays } from "./booked-days";

// Owner decision 4 (2026-12-01): a dot under each day of Reservar's strip on
// which she has a booking; a waitlist place is not a booking.
describe("bookedDays", () => {
  it("collects the La Paz days of her bookings", () => {
    const days = bookedDays([
      { kind: "booking", startsAt: "2026-11-30T13:00:00.000Z" },
      { kind: "booking", startsAt: "2026-12-03T01:30:00.000Z" },
      { kind: "waitlist", startsAt: "2026-12-04T13:00:00.000Z" },
    ]);

    expect([...days].sort()).toEqual(["2026-11-30", "2026-12-02"]);
  });

  it("is empty without bookings", () => {
    expect(bookedDays([]).size).toBe(0);
  });
});
