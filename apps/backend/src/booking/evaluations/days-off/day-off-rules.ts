import type { AuthenticatedPrincipal } from '../../../system-identity/authentication/resolve-authenticated-principal';
import { AdministrationError } from '../../administration/administration-errors';
import { runsOperations } from '../../staff-access';

export type DayOffState = 'pending' | 'approved' | 'rejected';

const longestDays = 92;
const day = 24 * 60 * 60 * 1_000;

const civilDate = (text: unknown): Date | null => {
  if (typeof text !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(text)) {
    return null;
  }
  const date = new Date(`${text}T00:00:00.000Z`);
  return Number.isNaN(date.getTime()) ||
    date.toISOString().slice(0, 10) !== text
    ? null
    : date;
};

const invalid = () => new AdministrationError('day_off_invalid');

// Staff usability 2.1 (owner, 2026-12-05): any range of days from today on,
// with her reason.
export const parseDayOffRequest = (
  input: { startsOn?: unknown; endsOn?: unknown; reason?: unknown },
  today: Date,
): { startsOn: Date; endsOn: Date; reason: string } => {
  const startsOn = civilDate(input.startsOn);
  const endsOn = civilDate(input.endsOn);
  const reason = typeof input.reason === 'string' ? input.reason.trim() : '';
  if (
    startsOn === null ||
    endsOn === null ||
    startsOn < today ||
    endsOn < startsOn ||
    (endsOn.getTime() - startsOn.getTime()) / day >= longestDays ||
    reason.length < 1 ||
    reason.length > 200
  ) {
    throw invalid();
  }
  return { startsOn, endsOn, reason };
};

// Days without Evaluations are hers at once; with Evaluations the studio
// decides, so the Administrator can negotiate (owner, 2026-12-05).
export const stateOnRequest = (bookedEvaluations: number): DayOffState =>
  bookedEvaluations === 0 ? 'approved' : 'pending';

export const decisionAllowed = (
  principal: AuthenticatedPrincipal,
  state: DayOffState,
): true => {
  if (!runsOperations(principal)) {
    throw new AdministrationError('administration_access_denied');
  }
  if (state !== 'pending') throw new AdministrationError('day_off_decided');
  return true;
};

// Approving an approved day off again resumes a run that stopped after the
// approval committed: it cancels what is still booked and tells no one twice.
export const approvalStep = (
  principal: AuthenticatedPrincipal,
  state: DayOffState,
): 'approve' | 'resume' => {
  if (!runsOperations(principal)) {
    throw new AdministrationError('administration_access_denied');
  }
  if (state === 'approved') return 'resume';
  decisionAllowed(principal, state);
  return 'approve';
};

// The Nutritionist withdraws a request still pending. Approved days off stay:
// their slots are withdrawn and a withdrawn slot is never published again, so
// she asks the studio instead. Withdrawing twice changes nothing (false).
export const endAllowed = (
  principal: AuthenticatedPrincipal,
  dayOff: {
    nutritionistStaffMemberId: string;
    state: DayOffState;
    endsOn: Date;
    endedAt: Date | null;
  },
  today: Date,
): boolean => {
  const { identity } = principal;
  if (identity.kind !== 'staff' || identity.role !== 'nutritionist') {
    throw new AdministrationError('administration_access_denied');
  }
  if (identity.staffMemberId !== dayOff.nutritionistStaffMemberId) {
    throw new AdministrationError('day_off_not_found');
  }
  if (dayOff.endedAt !== null) return false;
  if (dayOff.state === 'approved') {
    throw new AdministrationError('day_off_decided');
  }
  if (dayOff.state === 'rejected' || dayOff.endsOn < today) {
    throw new AdministrationError('day_off_over');
  }
  return true;
};
