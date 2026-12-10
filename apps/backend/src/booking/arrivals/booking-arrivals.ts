import type { AuthenticatedPrincipal } from '../../system-identity/authentication/resolve-authenticated-principal';
import { boliviaDate } from '../../time/bolivia-time';
import { AdministrationError } from '../administration/administration-errors';
import { worksAtBranch } from '../staff-access';

export type ArrivalTarget = {
  bookingState: 'booked' | 'cancelled' | 'rescheduled';
  sessionState: 'scheduled' | 'cancelled';
  branchId: string;
  startsAt: Date;
  liveArrival: boolean;
};

export type ArrivalIntent = 'record' | 'undo';

// Staff usability 3.1 (owner, 2026-12-05): the Assistant taps «Llegó» for a
// booked Client at the front desk of her Branch, on the class's day, and the
// Trainer's roster reads it as attended. Only the Assistant marks it; the
// Coordinator and the Administrator read it. A second tap or an undo of
// nothing changes nothing.
export const arrivalChange = (
  principal: AuthenticatedPrincipal,
  target: ArrivalTarget,
  now: Date,
  intent: ArrivalIntent,
): ArrivalIntent | 'nothing' => {
  const { identity } = principal;
  if (
    identity.kind !== 'staff' ||
    identity.role !== 'assistant' ||
    !worksAtBranch(identity, target.branchId)
  ) {
    throw new AdministrationError('administration_access_denied');
  }
  if (
    target.bookingState !== 'booked' ||
    target.sessionState !== 'scheduled' ||
    boliviaDate(target.startsAt).getTime() !== boliviaDate(now).getTime()
  ) {
    throw new AdministrationError('arrival_not_open');
  }
  if (intent === 'record') return target.liveArrival ? 'nothing' : 'record';
  return target.liveArrival ? 'undo' : 'nothing';
};
