import type { StudioRulesDto } from "@pilates/api-contracts";
import { isInsideCancellationWindow } from "@pilates/mobile-core";

/**
 * V02-06: the waitlist closes with the Cancellation Window (2 h 30 today).
 * Until the studio's rules are read the server gives the answer.
 */
export function isWaitlistClosed(
  startsAt: string,
  now: Date,
  rules: StudioRulesDto | undefined,
): boolean {
  return (
    rules !== undefined &&
    isInsideCancellationWindow(startsAt, now, rules.cancellationWindowMinutes)
  );
}
