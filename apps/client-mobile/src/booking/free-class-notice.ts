/**
 * Mis reservas' «Reserva confirmada» notes (round 2, C05g, C05j): one short
 * line each. The booking copy never says «gratis» (ADR-0016, OQ-1), so the
 * board's «Usaste tu clase gratis.» reads «Usaste tu clase de invitada.».
 */
export function usedFreeClass(): string {
  return "Usaste tu clase de invitada.";
}

/** «Te quedan 34 clases», «Te queda 1 clase» (C05g, without «en tu plan»). */
export function classesLeftNote(left: number): string {
  return left === 1 ? "Te queda 1 clase" : `Te quedan ${left} clases`;
}
