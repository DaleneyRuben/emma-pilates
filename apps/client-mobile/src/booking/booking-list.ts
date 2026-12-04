let opened = 0;

/**
 * Item 6 (owner, iPad): «Reservar una clase» and «Reservar otra clase» open
 * Reservar on its class list. `pop` closes a class detail left open in that
 * tab, such as the class just booked, instead of showing it again.
 *
 * R3-1: React Navigation applies a params object to a nested navigator only
 * once, so each press builds a new one; its `openedAt` also clears the
 * tablet split's chosen class.
 */
export function bookingList() {
  opened += 1;
  return { params: { openedAt: opened }, pop: true, screen: "Browse" } as const;
}

export type BookingListParams = ReturnType<typeof bookingList>;
