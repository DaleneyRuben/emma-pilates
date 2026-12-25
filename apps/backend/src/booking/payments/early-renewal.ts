import { PaymentRuleError } from './payment-errors';
import { isSubscriptionEffective } from './purchase-eligibility';

const dayMilliseconds = 24 * 60 * 60 * 1_000;

export type RenewalSubscription = {
  id: string;
  startsOn: Date;
  endsOn: Date;
  remainingClassAllowance: number;
  extraClasses: number;
  futureBookedCount: number;
  courtesy: boolean;
};

/**
 * What passes to the new Plan: all the old one still holds, or only the
 * classes booked from the new start on (booking ADR-0023).
 */
export type ClassesThatMove = 'all' | 'booked';

export type RenewalDecision = {
  startsOn: Date;
  chosen: boolean;
  subscriptionIdToEndEarly: string | null;
  endsOn?: Date;
  /** The Plan that ends early still holds classes, which pass to this one. */
  classesMove?: ClassesThatMove;
};

// booking ADR-0013: the next Plan of a Subscription that still holds classes
// starts on a chosen day from the day after its end through this many days
// after it.
export const nextPlanStartWindowDays = 28;

// No date, or one before the window (older builds send today), is the day
// after the end; a date past the window is refused.
const nextPlanStart = (
  currentEndsOn: Date,
  requested: Date | null,
  sold: boolean,
): Date => {
  const earliest = new Date(currentEndsOn.getTime() + dayMilliseconds);
  if (requested === null || requested.getTime() < earliest.getTime()) {
    return earliest;
  }
  const latest =
    currentEndsOn.getTime() + nextPlanStartWindowDays * dayMilliseconds;
  if (!sold && requested.getTime() > latest) {
    throw new PaymentRuleError(
      'start_date_out_of_window',
      'Start Date is outside the next Plan window',
    );
  }
  return requested;
};

// booking ADR-0005: with classes left (base allowance, extra classes, or a
// future booked Session, the same facts isSubscriptionEffective uses), the
// next Plan starts after the current one ends, inside ADR-0013's window.
// With none left, it starts on the chosen Start Date and the current one ends
// the day before. A Guest Pass or Courtesy Access is never renewed: the paid
// Plan starts on its chosen date and the courtesy one ends (H17). Only one
// future Subscription may exist.
export const decideRenewal = (context: {
  today: Date;
  current: RenewalSubscription;
  futureSubscriptionId: string | null;
  requested: Date | null;
  /** Judged when it was sold: a later opening may have moved it further. */
  sold?: boolean;
}): RenewalDecision => {
  if (context.futureSubscriptionId !== null) {
    throw new PaymentRuleError(
      'future_subscription_exists',
      'A future Subscription already exists',
    );
  }

  if (
    !context.current.courtesy &&
    isSubscriptionEffective(context.current, context.today)
  ) {
    // booking ADR-0023: a sale judged inside the current Plan was made with
    // no classes left. One given back since does not move the day she bought.
    if (
      context.sold === true &&
      context.requested !== null &&
      context.requested.getTime() <= context.current.endsOn.getTime()
    ) {
      return {
        startsOn: context.requested,
        chosen: false,
        subscriptionIdToEndEarly: context.current.id,
        endsOn: new Date(context.requested.getTime() - dayMilliseconds),
        classesMove: 'all',
      };
    }
    return {
      startsOn: nextPlanStart(
        context.current.endsOn,
        context.requested,
        context.sold === true,
      ),
      chosen: false,
      subscriptionIdToEndEarly: null,
    };
  }

  // booking ADR-0013: a start chosen inside the next Plan window, after the
  // current end, queues behind it even once its classes are spent, so an
  // advance transfer still confirms on the day it was sold for.
  const requested = context.requested;
  if (
    !context.current.courtesy &&
    requested !== null &&
    requested.getTime() > context.current.endsOn.getTime() &&
    requested.getTime() <=
      context.current.endsOn.getTime() +
        nextPlanStartWindowDays * dayMilliseconds
  ) {
    return {
      startsOn: requested,
      chosen: false,
      subscriptionIdToEndEarly: null,
    };
  }

  const startsOn = requested ?? context.today;
  return {
    startsOn,
    chosen: true,
    subscriptionIdToEndEarly: context.current.id,
    endsOn: new Date(startsOn.getTime() - dayMilliseconds),
  };
};
