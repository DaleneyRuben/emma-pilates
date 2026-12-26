/**
 * The staff app's capacity words (redesign round 2, owner Q13): «3/8 reservas»,
 * a «Llena» tag in the number's place when full, and «quedan 3 lugares» only
 * when three or fewer are left. Staff only: the client app and the admin web
 * keep `placesLabel` / `capacityLabel` (decision 1.5).
 */
export type SessionSeats = {
  /** The class's own count of free places, when it gives one. */
  availableSeats?: number;
  bookedCount: number;
  capacity: number;
};

/** The «Llena» tag that replaces the number on a full class. */
export const fullLabel = "Llena";

/** At or under this many free places, a class says how few are left. */
const fewPlaces = 3;

function freePlaces(seats: SessionSeats): number {
  return Math.max(0, seats.availableSeats ?? seats.capacity - seats.bookedCount);
}

export function isFull(seats: SessionSeats): boolean {
  return freePlaces(seats) === 0;
}

/** «3/8 reservas». */
export function reservationsLabel(seats: SessionSeats): string {
  return `${seats.bookedCount}/${seats.capacity} reservas`;
}

/** «quedan 3 lugares», «queda 1 lugar»; nothing with more left, or none. */
export function placesLeftNote(seats: SessionSeats): string | undefined {
  const free = freePlaces(seats);
  if (free === 1) return "queda 1 lugar";
  if (free > 1 && free <= fewPlaces) return `quedan ${free} lugares`;
  return undefined;
}

/** D14's one line: «5/8 reservas · quedan 3 lugares». */
export function capacityLine(seats: SessionSeats): string {
  return [reservationsLabel(seats), placesLeftNote(seats)].filter(Boolean).join(" · ");
}

/** The next class's card (E-R01, E-R01a): «Quedan 3 lugares» alone, or «3/8 reservas». */
export function fewPlacesOrBooked(seats: SessionSeats): string {
  const note = placesLeftNote(seats);
  return note === undefined
    ? reservationsLabel(seats)
    : note.charAt(0).toUpperCase() + note.slice(1);
}

/** A class row's pieces: the places, whether «Llena» replaces them, the note and the a11y words. */
export function sessionCapacity(seats: SessionSeats): {
  full: boolean;
  label: string;
  note: string | undefined;
  places: string;
} {
  const full = isFull(seats);
  const note = full ? undefined : placesLeftNote(seats);
  const places = reservationsLabel(seats);
  return {
    full,
    label: full ? fullLabel : [places, note].filter(Boolean).join(", "),
    note,
    places,
  };
}
