import type { AdministratorSessionAvailabilityDto } from "@pilates/api-contracts";

type Session = AdministratorSessionAvailabilityDto;

/** A Session that has started is past: Horario only reads it. */
export const hasStarted = (session: Session, now = Date.now()) =>
  new Date(session.startsAt).getTime() <= now;

/** The Cancellation Window: the waitlist closes with it (V02-06). */
export const isInsideWindow = (
  startsAt: string,
  minutes: number,
  now = Date.now(),
) => Date.parse(startsAt) - now <= minutes * 60_000;

/** Seats taken, by the fresher of the week's count and the roster. */
export const seatsTaken = (session: Session, booked: number | undefined) =>
  Math.max(session.bookedCount, booked ?? 0);
