/**
 * The Client reads a class's places as the free ones (owner 2026-11-19):
 * «5 de 8 libres», «Último lugar» or «Clase llena».
 */
export function freePlacesLabel(availableSeats: number, capacity: number): string {
  if (availableSeats <= 0) return "Clase llena";
  if (availableSeats === 1) return "Último lugar";
  return `${availableSeats} de ${capacity} libres`;
}

/** A Reservar row's places (owner decision 3): words, or a label for the last place and a full class. */
export type RowPlaces = { text: string } | { label: string; tone: "outline" | "solid" };

export function rowPlaces(availableSeats: number): RowPlaces {
  if (availableSeats <= 0) return { label: "Llena", tone: "outline" };
  if (availableSeats === 1) return { label: "1 lugar", tone: "solid" };
  return { text: `${availableSeats} lugares` };
}
