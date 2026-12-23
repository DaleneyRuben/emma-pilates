import type { AuthenticatedPrincipal } from '../../system-identity/authentication/resolve-authenticated-principal';
import { addCivilDays, boliviaDate } from '../../time/bolivia-time';
import { civilListDate } from '../../time/list-moment';
import { HealthPauseError } from './health-pause-errors';

const coordinatorDaysBack = 60;

export type HealthPauseRole = 'administrator' | 'coordinator';

/** Who she acts as, so an Administrator seeing as the Coordinator has her limits. */
export const healthPauseRoleOf = (
  principal: AuthenticatedPrincipal,
): HealthPauseRole =>
  principal.identity.kind === 'staff' &&
  principal.identity.role === 'administrator'
    ? 'administrator'
    : 'coordinator';

/** Owner 2026-12-22: only the Administrator goes further back than 60 days. */
export const earliestStartFor = (
  role: HealthPauseRole,
  now: Date,
): Date | null =>
  role === 'administrator'
    ? null
    : addCivilDays(boliviaDate(now), -coordinatorDaysBack);

/**
 * A pause the Administrator started earlier keeps its first day: the
 * Coordinator may still move its last one, or end it.
 */
export const requireStartWithinReach = (input: {
  role: HealthPauseRole;
  startsOn: Date;
  currentStartsOn: Date | null;
  now: Date;
}): void => {
  const { startsOn, currentStartsOn } = input;
  if (startsOn.getTime() === currentStartsOn?.getTime()) return;
  const earliest = earliestStartFor(input.role, input.now);
  if (earliest === null) return;
  if (
    startsOn < earliest ||
    (currentStartsOn !== null && currentStartsOn < earliest)
  ) {
    throw new HealthPauseError(
      'health_pause_starts_too_early',
      `Antes del ${civilListDate(earliest)}, solo la administradora puede empezarla.`,
    );
  }
};
