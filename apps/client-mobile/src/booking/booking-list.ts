/**
 * Item 6 (owner, iPad): «Reservar una clase» and «Reservar otra clase» open
 * Reservar on its class list. `pop` closes a class detail left open in that
 * tab, such as the class just booked, instead of showing it again.
 */
export const bookingList = { screen: "Browse", pop: true } as const;
