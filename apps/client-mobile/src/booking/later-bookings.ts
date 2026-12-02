import type { UpcomingBookingDto } from "@pilates/api-contracts";

/**
 * Mis reservas' «Después» list (redesign C05, C05l2): every upcoming place but
 * the next booking, bookings and waitlist places together, by start time. A
 * stable sort keeps the API's order for places that start together.
 */
export function laterInDateOrder(
  items: readonly UpcomingBookingDto[],
  next: UpcomingBookingDto | undefined,
): UpcomingBookingDto[] {
  return items
    .filter((item) => item !== next)
    .map((item, index) => ({ index, item, start: Date.parse(item.startsAt) }))
    .sort((a, b) => a.start - b.start || a.index - b.index)
    .map(({ item }) => item);
}
