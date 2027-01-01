import { formatListDate } from "@pilates/api-contracts";

import { useNarrowPhone } from "./narrow-phone";
import { dayHeading } from "./session-time";

/**
 * «Instructora · Lunes 2 de noviembre» over a staff home's title; «Instructora
 * · lun 2 nov» on a narrow phone, where the whole date would break the capsule
 * in two lines (STB-030).
 */
export function useRoleDayEyebrow(role: string, today: string): string {
  const narrow = useNarrowPhone();
  return `${role} · ${narrow ? formatListDate(today) : dayHeading(today)}`;
}
