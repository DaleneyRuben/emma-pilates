import { formatDateTime } from "@pilates/api-contracts";
import type {
  AdministratorSessionAvailabilityDto,
  AdministratorSessionRosterDto,
} from "@pilates/api-contracts";
import { boliviaParts } from "../lib/bolivia-time";
import { placesLeft } from "./session-labels";
import { hasStarted, seatsTaken } from "./session-seats";

type Session = AdministratorSessionAvailabilityDto;

/** «Lun 23 nov · 07:00 – 08:00», over the class's name. */
export function classTimeLine(session: Session): string {
  const when = formatDateTime(session.startsAt);
  return `${when.charAt(0).toLocaleUpperCase("es")}${when.slice(1)} – ${boliviaParts(session.endsAt).time}`;
}

// AW03: «Daniela Ortiz · 8 de 8 reservas · 2 en lista de espera» (invariant
// 4). The roster refreshes after a booking while the panel keeps the Session
// it opened with, so its counts win (finding 81).
export function classOccupancyLine(
  session: Session,
  roster: AdministratorSessionRosterDto | undefined,
): string {
  const waiting = Math.max(session.waitlistCount, roster?.waitlist.length ?? 0);
  return [
    session.trainerName,
    `${seatsTaken(session, roster?.bookings.length)} de ${session.capacity} reservas`,
    ...(waiting > 0 ? [`${waiting} en lista de espera`] : []),
  ].join(" · ");
}

/** The class's tag: «Pasada», «Llena», «1 lugar», «8 lugares». */
export const classStatus = (
  session: Session,
  roster: AdministratorSessionRosterDto | undefined,
): string =>
  hasStarted(session)
    ? "Pasada"
    : placesLeft(
        session.capacity - seatsTaken(session, roster?.bookings.length),
      );
