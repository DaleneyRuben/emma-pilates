import type { ClientFreezeDto } from "@pilates/api-contracts";

export type FreezeCardState = "requested" | "approved" | "running" | "refused";

/**
 * Which row a Freeze shows today: none once an approved Freeze is over or
 * after she withdrew it (Mi plan then offers Pausar plan again).
 */
export function freezeCardState(freeze: ClientFreezeDto, today: string): FreezeCardState | null {
  if (freeze.state === "requested") return "requested";
  if (freeze.state === "refused") return "refused";
  if (freeze.state !== "approved") return null;
  if (today < freeze.startsOn) return "approved";
  return today <= freeze.endsOn ? "running" : null;
}
