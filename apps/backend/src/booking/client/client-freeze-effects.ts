import { endWithFreeze } from '../payments/freeze';
import {
  addOpenDaysToStart,
  openDaysIn,
  type ClosedDays,
} from '../studio-closures/closed-days';
import type {
  ClientFreezeSummary,
  ClientSubscriptionView,
} from './client-subscription';

const civil = (date: Date): string => date.toISOString().slice(0, 10);
const day = (text: string): Date => new Date(`${text}T00:00:00.000Z`);

// Requested: what approving it would do. Approved: what it did, unless
// something else has moved, voided or started that plan since.
export const withFreezeEffects = (
  freeze: ClientFreezeSummary | null,
  planEndsOn: Date,
  queuedPlanStartsOn: string | null,
  closed: ClosedDays,
): ClientFreezeSummary | null => {
  if (freeze === null) return null;
  const { nextPlanStartsOn, nextPlanStartsOnAfter, ...own } = freeze;
  if (freeze.state === 'requested') {
    const dates = {
      startsOn: day(freeze.startsOn),
      endsOn: day(freeze.endsOn),
    };
    return {
      ...own,
      planEndsOnAfter: civil(endWithFreeze(planEndsOn, dates, closed)),
      ...(queuedPlanStartsOn === null
        ? {}
        : {
            nextPlanStartsOn: queuedPlanStartsOn,
            nextPlanStartsOnAfter: civil(
              addOpenDaysToStart(
                day(queuedPlanStartsOn),
                openDaysIn(dates, closed),
                closed,
              ),
            ),
          }),
    };
  }
  if (queuedPlanStartsOn === null) return own;
  return nextPlanStartsOnAfter === queuedPlanStartsOn
    ? { ...own, nextPlanStartsOn, nextPlanStartsOnAfter }
    : own;
};

export const closedDaysAhead = (
  closed: ClosedDays,
  today: Date,
): Pick<ClientSubscriptionView, 'closedDays'> => {
  const ahead = [...closed]
    .filter((instant) => instant >= today.getTime())
    .sort((one, other) => one - other)
    .map((instant) => civil(new Date(instant)));
  return ahead.length === 0 ? {} : { closedDays: ahead };
};
