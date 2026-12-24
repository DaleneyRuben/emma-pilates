import { addCivilDays, boliviaDate } from '../../time/bolivia-time';
import {
  addOpenDays,
  noClosedDays,
  openDaysIn,
  type ClosedDays,
} from '../studio-closures/closed-days';
import { beyondAbsorbed } from './absorbed-days';
import {
  daysFrom,
  movedByFreezes,
  movePlans,
  moveSales,
  type FreezeMoveFact,
} from './later-plans';

/** Both days are paused days: she can book again the day after `endsOn`. */
export type HealthPauseDates = { startsOn: Date; endsOn: Date };

export type HealthPauseRefusalCode =
  | 'health_pause_dates_invalid'
  | 'health_pause_ends_in_past'
  | 'health_pause_already_ended'
  | 'health_pause_overlaps'
  | 'health_pause_no_plan'
  | 'health_pause_attended'
  | 'health_pause_payment_observed'
  | 'health_pause_class_already_used'
  | 'health_pause_no_classes_left'
  | 'health_pause_other_outside_plan';

export type HealthPausePlan = HealthPauseDates & {
  id: string;
  kind: 'paid' | 'courtesy' | 'guest_pass';
  /** Its payment is under a live Observation. */
  held: boolean;
  /** Below zero when a class the pause returned was spent afterwards. */
  classesLeft: number;
};

export type HealthPauseClass = {
  bookingId: string;
  subscriptionId: string;
  startsAt: Date;
  /** A late cancellation is one whose class was not returned. */
  state: 'booked' | 'cancelled_late';
  attendance: 'attended' | 'no_show' | null;
  /** The pause being changed already returned it. */
  returnedByPause?: boolean;
};

export type HealthPauseSale = {
  id: string;
  kind: 'payment' | 'purchase_intent';
  startsOn: Date;
};

export type HealthPauseFreeze = HealthPauseDates & {
  id: string;
  subscriptionId: string;
  state: 'requested' | 'approved';
};

/**
 * Everything as it would be without the pause under decision. When a pause is
 * being changed, its own effects are already taken off.
 */
export type HealthPauseFacts = {
  now: Date;
  plans: readonly HealthPausePlan[];
  classes: readonly HealthPauseClass[];
  /** Sales that are not a plan yet. */
  sales: readonly HealthPauseSale[];
  freezes: readonly HealthPauseFreeze[];
  otherPauses: readonly (HealthPauseDates & { subscriptionId?: string })[];
  /**
   * Days of the approved Freezes this pause already removed for good, by the
   * plan that had them.
   */
  withdrawnFreezeDays?: ReadonlyMap<string, number>;
  /** Those Freezes. */
  withdrawnFreezes?: readonly string[];
  /** What each approved Freeze moved after its plan. */
  freezeMoves?: readonly FreezeMoveFact[];
  /** Days the studio closed and gave back: no pause gives them again. */
  closedDays?: ClosedDays;
  /**
   * Days of the pause being changed that a renewal cut off its plan: they
   * neither lengthen it nor move what comes after it.
   */
  absorbed?: { planId: string; days: number };
};

export type HealthPauseReturn = {
  bookingId: string;
  subscriptionId: string;
  cause: 'cancelled' | 'missed' | 'late_cancellation';
};

export type HealthPauseFreezeEffect =
  | { id: string; effect: 'withdrawn' }
  | { id: string; effect: 'shortened'; endsOn: Date };

export type HealthPauseOutcome = {
  allowed: true;
  subscriptionId: string;
  days: number;
  planEndsOnBefore: Date;
  /** Only when the plan before it moves its start. */
  planStartsOn?: Date;
  planEndsOn: Date;
  /** Her last plan's end without the pauses further ahead it now reaches. */
  endsOnBeforeAhead?: Date;
  canBookFrom: Date;
  returned: HealthPauseReturn[];
  movedPlans: (HealthPauseDates & { id: string })[];
  movedSales: HealthPauseSale[];
  freezes: HealthPauseFreezeEffect[];
};

export type HealthPauseRefusal = {
  allowed: false;
  code: HealthPauseRefusalCode;
};

const pausedDays = (dates: HealthPauseDates): number =>
  daysFrom(dates.startsOn, dates.endsOn) + 1;

const covers = (dates: HealthPauseDates, day: Date): boolean =>
  dates.startsOn <= day && day <= dates.endsOn;

const cross = (one: HealthPauseDates, other: HealthPauseDates): boolean =>
  one.startsOn <= other.endsOn && other.startsOn <= one.endsOn;

const refuse = (code: HealthPauseRefusalCode): HealthPauseRefusal => ({
  allowed: false,
  code,
});

const refuseDates = (
  facts: HealthPauseFacts,
  dates: HealthPauseDates,
  current: HealthPauseDates | undefined,
): HealthPauseRefusalCode | null => {
  const yesterday = addCivilDays(boliviaDate(facts.now), -1);
  if (dates.endsOn < dates.startsOn) return 'health_pause_dates_invalid';
  if (current !== undefined && current.endsOn <= yesterday) {
    return 'health_pause_already_ended';
  }
  if (dates.endsOn < yesterday) return 'health_pause_ends_in_past';
  return facts.otherPauses.some((other) => cross(other, dates))
    ? 'health_pause_overlaps'
    : null;
};

type FreezeOutcome = {
  effect: HealthPauseFreezeEffect;
  subscriptionId: string;
  /** Days the plan had been given for it and did not use. */
  unusedDays: number;
};

// A request never survives. An approved one gives way only where they cross:
// it ends the day before if it was running, and otherwise never happened.
const settleFreezes = (
  facts: HealthPauseFacts,
  dates: HealthPauseDates,
): FreezeOutcome[] => {
  const today = boliviaDate(facts.now);
  const closed = facts.closedDays ?? noClosedDays;
  return facts.freezes.flatMap((freeze): FreezeOutcome[] => {
    const { id, subscriptionId } = freeze;
    const withdrawn = { id, effect: 'withdrawn' } as const;
    if (freeze.state === 'requested') {
      return [{ effect: withdrawn, subscriptionId, unusedDays: 0 }];
    }
    if (!cross(freeze, dates)) return [];
    if (freeze.startsOn <= today && freeze.startsOn < dates.startsOn) {
      const endsOn = addCivilDays(dates.startsOn, -1);
      return [
        {
          effect: { id, effect: 'shortened', endsOn },
          subscriptionId,
          unusedDays: openDaysIn(
            { startsOn: dates.startsOn, endsOn: freeze.endsOn },
            closed,
          ),
        },
      ];
    }
    return [
      {
        effect: withdrawn,
        subscriptionId,
        unusedDays: openDaysIn(freeze, closed),
      },
    ];
  });
};

// She may be back already when somebody shortens the pause she had: what she
// attended after its new last day does not stop it.
const attendedSince = (
  facts: HealthPauseFacts,
  dates: HealthPauseDates,
  current: HealthPauseDates | undefined,
): boolean =>
  facts.classes.some((booking) => {
    const day = boliviaDate(booking.startsAt);
    const backAgain =
      current !== undefined &&
      dates.startsOn >= current.startsOn &&
      day > dates.endsOn;
    const alreadyReturned =
      booking.returnedByPause === true && covers(dates, day);
    return (
      booking.attendance === 'attended' &&
      !alreadyReturned &&
      !backAgain &&
      day >= dates.startsOn
    );
  });

const isCovered = (
  booking: HealthPauseClass,
  terms: ReadonlyMap<string, HealthPauseDates>,
): boolean => {
  const term = terms.get(booking.subscriptionId);
  return term === undefined || covers(term, boliviaDate(booking.startsAt));
};

const returnCause = (
  booking: HealthPauseClass,
  now: Date,
  dates: HealthPauseDates,
  terms: ReadonlyMap<string, HealthPauseDates>,
  paidPlans: ReadonlySet<string>,
): HealthPauseReturn['cause'] | null => {
  const day = boliviaDate(booking.startsAt);
  const paused = covers(dates, day);
  const spentInside = paused && paidPlans.has(booking.subscriptionId);
  if (booking.state === 'cancelled_late') {
    return spentInside ? 'late_cancellation' : null;
  }
  if (booking.startsAt > now) {
    return paused || !isCovered(booking, terms) ? 'cancelled' : null;
  }
  return spentInside ? 'missed' : null;
};

/**
 * Whether another pause would start on a day its plan no longer covers. The
 * days that one and those after it gave the plan do not count: a plan does
 * not reach a pause thanks to the pause itself. Plans before the paused one
 * never change, so their pauses are not looked at.
 */
export const leavesPauseOutside = (
  otherPauses: HealthPauseFacts['otherPauses'],
  terms: ReadonlyMap<string, HealthPauseDates>,
  pausedPlanStart: Date,
  closed: ClosedDays = noClosedDays,
): boolean =>
  otherPauses.some((other) => {
    const term =
      other.subscriptionId === undefined
        ? undefined
        : terms.get(other.subscriptionId);
    if (term === undefined || term.startsOn < pausedPlanStart) return false;
    const ownDays = otherPauses
      .filter(
        (pause) =>
          pause.subscriptionId === other.subscriptionId &&
          pause.startsOn >= other.startsOn,
      )
      .reduce((total, pause) => total + openDaysIn(pause, closed), 0);
    return !covers(
      {
        startsOn: term.startsOn,
        endsOn: addOpenDays(term.endsOn, -ownDays, closed),
      },
      other.startsOn,
    );
  });

const refuseClasses = (
  facts: HealthPauseFacts,
  target: HealthPausePlan,
  dates: HealthPauseDates,
  returned: readonly HealthPauseReturn[],
  changing: boolean,
): HealthPauseRefusalCode | null => {
  const left = (plan: HealthPausePlan): number =>
    plan.classesLeft +
    returned.filter((item) => item.subscriptionId === plan.id).length;
  if (facts.plans.some((plan) => left(plan) < 0)) {
    return 'health_pause_class_already_used';
  }
  const returnedIds = new Set(returned.map((item) => item.bookingId));
  const bookedAfter = facts.classes.some(
    (booking) =>
      booking.subscriptionId === target.id &&
      booking.state === 'booked' &&
      booking.startsAt > facts.now &&
      boliviaDate(booking.startsAt) > dates.endsOn &&
      !returnedIds.has(booking.bookingId),
  );
  return !changing && left(target) === 0 && !bookedAfter
    ? 'health_pause_no_classes_left'
    : null;
};

/**
 * What a health pause does to a client's plans, classes, sales and Freezes.
 * `current` is the pause being changed; without it a new one is granted.
 */
export const planHealthPause = (
  facts: HealthPauseFacts,
  dates: HealthPauseDates,
  current?: HealthPauseDates,
): HealthPauseOutcome | HealthPauseRefusal => {
  const wrongDates = refuseDates(facts, dates, current);
  if (wrongDates !== null) return refuse(wrongDates);
  const closed = facts.closedDays ?? noClosedDays;

  const freezes = settleFreezes(facts, dates);
  const unusedDays = (planId: string): number =>
    freezes
      .filter((freeze) => freeze.subscriptionId === planId)
      .reduce((total, freeze) => total + freeze.unusedDays, 0);
  // Without the days of a removed Freeze the plan may end before the pause.
  // The newest one wins where an ended plan still shares days with it.
  const target = [...facts.plans]
    .sort((one, other) => other.startsOn.getTime() - one.startsOn.getTime())
    .find(
      (plan) =>
        plan.kind === 'paid' &&
        covers(
          {
            startsOn: plan.startsOn,
            endsOn: addOpenDays(plan.endsOn, -unusedDays(plan.id), closed),
          },
          dates.startsOn,
        ),
    );
  if (target === undefined) return refuse('health_pause_no_plan');
  if (attendedSince(facts, dates, current))
    return refuse('health_pause_attended');
  const onlyShorter =
    current !== undefined &&
    dates.startsOn >= current.startsOn &&
    dates.endsOn <= current.endsOn;
  if (target.held && !onlyShorter) {
    return refuse('health_pause_payment_observed');
  }

  const days = pausedDays(dates);
  const added = beyondAbsorbed(
    openDaysIn(dates, closed) - unusedDays(target.id),
    facts.absorbed?.planId === target.id ? facts.absorbed.days : 0,
  );
  const planEndsOn = addOpenDays(target.endsOn, added, closed);
  const alreadyLost = (planId: string): number =>
    facts.withdrawnFreezeDays?.get(planId) ?? 0;
  const gained = added - alreadyLost(target.id);
  const lostFreezes = new Set([
    ...(facts.withdrawnFreezes ?? []),
    ...freezes
      .filter((freeze) => freeze.unusedDays > 0)
      .map((freeze) => freeze.effect.id),
  ]);
  const { plans: laterPlans, saleFollows } = movePlans(
    facts.plans,
    { startsOn: target.startsOn, endsOn: planEndsOn, gained },
    {
      now: unusedDays,
      before: alreadyLost,
      moved: movedByFreezes(facts.freezeMoves, lostFreezes),
    },
    closed,
  );
  const paidPlans = new Set(
    facts.plans.filter((plan) => plan.kind === 'paid').map((plan) => plan.id),
  );
  const terms = new Map<string, HealthPauseDates>([
    ...facts.plans.map((plan) => [plan.id, plan] as const),
    ...laterPlans.map((plan) => [plan.id, plan] as const),
    [target.id, { startsOn: target.startsOn, endsOn: planEndsOn }],
  ]);
  if (leavesPauseOutside(facts.otherPauses, terms, target.startsOn, closed)) {
    return refuse('health_pause_other_outside_plan');
  }
  const returned = facts.classes.flatMap((booking) => {
    const { bookingId, subscriptionId } = booking;
    const cause = returnCause(booking, facts.now, dates, terms, paidPlans);
    return cause === null ? [] : [{ bookingId, subscriptionId, cause }];
  });
  const wrongClasses = refuseClasses(
    facts,
    target,
    dates,
    returned,
    current !== undefined,
  );
  if (wrongClasses !== null) return refuse(wrongClasses);

  return {
    allowed: true,
    subscriptionId: target.id,
    days,
    planEndsOnBefore: target.endsOn,
    planEndsOn,
    canBookFrom: addCivilDays(dates.endsOn, 1),
    returned,
    movedPlans: laterPlans.filter((moved) =>
      facts.plans.some(
        (plan) =>
          plan.id === moved.id &&
          (plan.startsOn.getTime() !== moved.startsOn.getTime() ||
            plan.endsOn.getTime() !== moved.endsOn.getTime()),
      ),
    ),
    movedSales: moveSales(
      facts.sales,
      saleFollows,
      laterPlans.at(-1)?.endsOn ?? planEndsOn,
      closed,
    ),
    freezes: freezes.map((freeze) => freeze.effect),
  };
};

/**
 * Taking off a pause that has not started. The facts are already without it;
 * only a booking on a day no plan covers any more still has to go.
 */
export const planHealthPauseRemoval = (
  facts: Pick<HealthPauseFacts, 'now' | 'plans' | 'classes'>,
): HealthPauseReturn[] => {
  const terms = new Map(facts.plans.map((plan) => [plan.id, plan] as const));
  return facts.classes
    .filter(
      (booking) =>
        booking.state === 'booked' &&
        booking.startsAt > facts.now &&
        !isCovered(booking, terms),
    )
    .map(({ bookingId, subscriptionId }) => ({
      bookingId,
      subscriptionId,
      cause: 'cancelled',
    }));
};
