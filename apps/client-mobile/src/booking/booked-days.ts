import { boliviaCivilDate } from "@pilates/mobile-core";

/** The La Paz days on which she holds a booking (owner decision 4); a waitlist place does not count. */
export function bookedDays(items: readonly { kind: string; startsAt: string }[]): Set<string> {
  return new Set(
    items
      .filter((item) => item.kind === "booking")
      .map((item) => boliviaCivilDate(new Date(item.startsAt))),
  );
}
