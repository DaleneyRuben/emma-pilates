import { unreachedClientsNote, type UnreachedClientDto } from "@pilates/api-contracts";

/**
 * Boards E7: what «Clase cancelada» says under its title. It never says
 * everybody was told: an older server does not send `unreached`, and then
 * only the returned classes are known.
 */
export const cancelledNote = (
  affected: number,
  unreached: readonly UnreachedClientDto[] = [],
): string | undefined =>
  affected === 0
    ? undefined
    : (unreachedClientsNote(unreached) ?? "Cada clienta recuperó su clase.");
