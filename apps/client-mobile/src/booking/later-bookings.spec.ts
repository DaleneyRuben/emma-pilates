import type { UpcomingBookingDto } from "@pilates/api-contracts";

import { laterInDateOrder } from "./later-bookings";

const item = (
  id: string,
  startsAt: string,
  kind: "booking" | "waitlist" = "booking",
): UpcomingBookingDto =>
  ({
    kind,
    ...(kind === "booking" ? { bookingId: id } : { waitlistEntryId: id }),
    sessionId: `session-${id}`,
    classTypeName: "Mat Pilates",
    trainerName: "Daniela Ortiz",
    branchName: "Achumani",
    startsAt,
    endsAt: startsAt,
  }) as UpcomingBookingDto;

// Redesign C05l2 (kit 25-mis-reservas): a waitlist place is a row of the
// «Después» list, in date order with the bookings.
describe("laterInDateOrder", () => {
  const next = item("next", "2026-11-30T13:00:00Z");
  const mie = item("mie", "2026-12-02T22:30:00Z");
  const jue = item("jue", "2026-12-03T22:00:00Z", "waitlist");
  const vie = item("vie", "2026-12-04T13:00:00Z");

  it("leaves out the next booking", () => {
    expect(laterInDateOrder([next, mie, vie], next)).toEqual([mie, vie]);
  });

  it("puts a waitlist place between the bookings by its start", () => {
    expect(laterInDateOrder([next, mie, vie, jue], next)).toEqual([mie, jue, vie]);
  });

  it("puts first a waitlist place that starts before every following booking", () => {
    const early = item("early", "2026-11-29T13:00:00Z", "waitlist");
    expect(laterInDateOrder([next, mie, early], next)).toEqual([early, mie]);
  });

  it("keeps everything when there is no next booking", () => {
    expect(laterInDateOrder([vie, jue], undefined)).toEqual([jue, vie]);
  });

  it("keeps the API's order for places that start together", () => {
    const twin = item("twin", mie.startsAt, "waitlist");
    expect(laterInDateOrder([next, twin, mie], next)).toEqual([twin, mie]);
  });

  it("does not change the list it is given", () => {
    const list = [next, vie, jue];
    laterInDateOrder(list, next);
    expect(list).toEqual([next, vie, jue]);
  });
});
