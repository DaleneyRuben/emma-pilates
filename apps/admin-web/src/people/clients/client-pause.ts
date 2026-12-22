import type { AdminClientDetailDto } from "@pilates/api-contracts";
import { boliviaToday } from "../../lib/bolivia-time";

/**
 * Whether her approved Freeze is running today: before its first day and
 * after its last she is still «Activa» (owner, 2026-12-22).
 */
export const isPaused = (
  view: AdminClientDetailDto["subscription"],
): boolean => {
  if (view.status !== "active" || view.freeze?.state !== "approved")
    return false;
  const today = boliviaToday();
  return view.freeze.startsOn <= today && today <= view.freeze.endsOn;
};
