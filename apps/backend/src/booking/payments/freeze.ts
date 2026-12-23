import { boliviaDate } from '../../time/bolivia-time';
import {
  addOpenDays,
  noClosedDays,
  openDaysIn,
  type ClosedDays,
} from '../studio-closures/closed-days';

export const bookingDuringFreezeMessage = (endsOn: Date): string =>
  `Booking is during a Freeze until ${endsOn.toISOString().slice(0, 10)}`;

const dayMilliseconds = 24 * 60 * 60 * 1_000;

const daysBetween = (from: Date, until: Date): number =>
  (until.getTime() - from.getTime()) / dayMilliseconds + 1;

export type FreezeRefusalCode =
  'freeze_not_allowed' | 'freeze_start_in_past' | 'freeze_outside_term';

export type FreezeRequestFacts = {
  subscriptionId: string;
  clientId: string;
  durationDays: number;
  /** Current term end, before this Freeze extends it. */
  endsOn: Date;
  /** Bolivia civil date of the request, or of the approval. */
  today: Date;
  /**
   * Approval of a start already past is refused. A start of today stays
   * allowed: the morning's class is kept because its Session is already
   * over, and classes that have not started yet are cancelled.
   */
  approving?: boolean;
  startsOn: Date;
  endsOnRequest: Date;
  existingRequest: 'requested' | 'approved' | 'refused' | null;
  /** Current term start. Absent only for a caller that has not loaded it. */
  subscriptionStartsOn?: Date;
  /** Booking ADR-0015: a live Observation holds the Subscription. */
  held?: boolean;
  /** Days the studio closed and gave back: the Freeze never gives them. */
  closedDays?: ClosedDays;
};

/** The plan's end once it has the days of that Freeze. */
export const endWithFreeze = (
  planEndsOn: Date,
  freeze: { startsOn: Date; endsOn: Date },
  closed: ClosedDays = noClosedDays,
): Date => addOpenDays(planEndsOn, openDaysIn(freeze, closed), closed);

const refused = (code: FreezeRefusalCode) =>
  ({ allowed: false, code }) as const;

// Once counts a requested or an approved Freeze. A refusal does not.
export const countedFreezeRequest = (
  freezes: readonly { state: string }[],
): 'requested' | 'approved' | null => {
  const counted = freezes.find((freeze) => {
    const state = freeze.state.toLowerCase();
    return state === 'requested' || state === 'approved';
  });
  if (counted === undefined) {
    return null;
  }
  return counted.state.toLowerCase() === 'approved' ? 'approved' : 'requested';
};

// booking ADR-0010: once per Subscription, on a Plan of 90 days or more, for
// at most 15 days, never starting before today, and inside the current term.
// A queued renewal does not cap it: an approval moves what comes after the
// plan (owner 2026-12-22).
// Once counts a requested or an approved Freeze. A refusal does not.
export const decideFreezeRequest = (
  facts: FreezeRequestFacts,
):
  | { allowed: true; frozenDays: number; extendedEndsOn: Date }
  | { allowed: false; code: FreezeRefusalCode } => {
  const today = boliviaDate(facts.today);
  const frozenDays = daysBetween(facts.startsOn, facts.endsOnRequest);
  if (
    !Number.isInteger(frozenDays) ||
    facts.existingRequest === 'requested' ||
    facts.existingRequest === 'approved' ||
    facts.held === true ||
    facts.durationDays < 90 ||
    frozenDays < 1 ||
    frozenDays > 15
  ) {
    return refused('freeze_not_allowed');
  }
  // Compare calendar days. A stored civil date is UTC midnight, so reading
  // it again as an instant moves it to the previous evening in La Paz.
  const startsOn = Date.UTC(
    facts.startsOn.getUTCFullYear(),
    facts.startsOn.getUTCMonth(),
    facts.startsOn.getUTCDate(),
  );
  if (startsOn < today.getTime()) {
    return refused('freeze_start_in_past');
  }
  if (
    (facts.subscriptionStartsOn !== undefined &&
      facts.startsOn.getTime() < facts.subscriptionStartsOn.getTime()) ||
    facts.endsOnRequest.getTime() > facts.endsOn.getTime()
  ) {
    return refused('freeze_outside_term');
  }
  return {
    allowed: true,
    frozenDays,
    extendedEndsOn: endWithFreeze(
      facts.endsOn,
      { startsOn: facts.startsOn, endsOn: facts.endsOnRequest },
      facts.closedDays,
    ),
  };
};
