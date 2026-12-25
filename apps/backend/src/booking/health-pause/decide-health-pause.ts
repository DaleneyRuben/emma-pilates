import type { Prisma } from '../../generated/prisma/client';
import { addCivilDays } from '../../time/bolivia-time';
import { civilListDate } from '../../time/list-moment';
import { pausesReached } from '../payments/carry-pauses';
import { readPausesAhead } from '../payments/carry-pauses-ahead';
import { noClosedDays, openDaysIn } from '../studio-closures/closed-days';
import {
  decidePaidDays,
  pausesAfter,
  withUncovered,
} from './decided-paid-days';
import { lastAttendedOn } from './health-pause-blocker';
import { HealthPauseError } from './health-pause-errors';
import { moveSales } from './later-plans';
import {
  loadHealthPauseFacts,
  type LoadedHealthPause,
} from './load-health-pause';
import {
  planHealthPause,
  type HealthPauseDates,
  type HealthPauseOutcome,
} from './plan-health-pause';
import type { StoredHealthPause } from './stored-health-pause';

// A sale not confirmed yet follows the days her last plan gained with them.
const salesPastPauses = (
  { sales, closedDays = noClosedDays }: LoadedHealthPause['facts'],
  { movedSales }: HealthPauseOutcome,
  gained: HealthPauseDates,
): HealthPauseOutcome['movedSales'] => {
  const byId = (moved: HealthPauseOutcome['movedSales']) =>
    new Map(moved.map((sale) => [sale.id, sale] as const));
  const before = byId(movedSales);
  const now = sales.map((sale) => before.get(sale.id) ?? sale);
  const days = openDaysIn(gained, closedDays);
  const after = moveSales(now, () => days, gained.endsOn, closedDays);
  return [...new Map([...before, ...byId(after)]).values()];
};

/**
 * A pause that lay beyond the plan a renewal cut, brought back onto it: that
 * plan gains nothing with it, and the renewal takes the days it covers.
 */
export const isBrought = (
  { facts }: LoadedHealthPause,
  { subscriptionId }: HealthPauseOutcome,
): boolean =>
  facts.absorbed?.days === Infinity && facts.absorbed.planId === subscriptionId;

// Her last plan may now reach a pause that a renewal had left further ahead,
// whose days count for no plan yet (booking ADR-0005).
const withPausesAhead = async (
  transaction: Prisma.TransactionClient,
  {
    clientId,
    current,
    dates,
  }: {
    clientId: string;
    current: StoredHealthPause | null;
    dates: HealthPauseDates;
  },
  loaded: LoadedHealthPause,
  outcome: HealthPauseOutcome,
): Promise<HealthPauseOutcome> => {
  const ahead = await readPausesAhead(transaction, clientId);
  if (ahead === null) return outcome;
  const touched = new Set(outcome.freezes.map(({ id }) => id));
  const brought = isBrought(loaded, outcome);
  const plan = planDatesAfter(loaded, outcome).get(ahead.plan.id)!;
  const last = pausesReached(
    plan,
    ahead.pauses
      .filter(({ id }) => !touched.has(id) && (id !== current?.id || brought))
      .map((pause) =>
        pause.id === current?.id ? { ...pause, ...dates } : pause,
      )
      .filter(({ endsOn }) => endsOn >= plan.startsOn)
      .sort((one, other) => one.startsOn.getTime() - other.startsOn.getTime()),
    loaded.facts.closedDays ?? noClosedDays,
  ).at(-1);
  if (last === undefined) return outcome;
  const { planEndsOn } = last;
  const longer = {
    ...outcome,
    endsOnBeforeAhead: plan.endsOn,
    movedSales: salesPastPauses(loaded.facts, outcome, {
      startsOn: addCivilDays(plan.endsOn, 1),
      endsOn: planEndsOn,
    }),
  };
  return ahead.plan.id === outcome.subscriptionId
    ? { ...longer, planEndsOn }
    : {
        ...longer,
        movedPlans: [
          ...outcome.movedPlans.filter(({ id }) => id !== ahead.plan.id),
          { id: ahead.plan.id, startsOn: plan.startsOn, endsOn: planEndsOn },
        ],
      };
};

const withPaidDays = async (
  transaction: Prisma.TransactionClient,
  { clientId, dates }: { clientId: string; dates: HealthPauseDates },
  loaded: LoadedHealthPause,
  outcome: HealthPauseOutcome,
): Promise<HealthPauseOutcome> => {
  const kept = await decidePaidDays(transaction, {
    clientId,
    loaded,
    planDates: planDatesAfter(loaded, outcome),
    pauses: pausesAfter(loaded, { pause: dates, effects: outcome.freezes }),
  });
  if (kept.length === 0) return outcome;
  const own = kept.find(({ id }) => id === outcome.subscriptionId);
  const others = kept.filter(({ id }) => id !== outcome.subscriptionId);
  const moved = {
    ...outcome,
    planStartsOn: own?.startsOn,
    planEndsOn: own?.endsOn ?? outcome.planEndsOn,
    movedPlans: [
      ...outcome.movedPlans.filter(
        (plan) => !others.some(({ id }) => id === plan.id),
      ),
      ...others,
    ],
  };
  return {
    ...moved,
    returned: withUncovered(
      outcome.returned,
      loaded,
      planDatesAfter(loaded, moved),
    ),
  };
};

/** The same decision for the preview and for the change it announces. */
export const decideHealthPause = async (
  transaction: Prisma.TransactionClient,
  input: {
    clientId: string;
    dates: HealthPauseDates;
    current: StoredHealthPause | null;
    now: Date;
  },
): Promise<{ loaded: LoadedHealthPause; outcome: HealthPauseOutcome }> => {
  const { dates, current } = input;
  const since =
    current !== null && current.startsOn < dates.startsOn
      ? current.startsOn
      : dates.startsOn;
  const loaded = await loadHealthPauseFacts(transaction, { ...input, since });
  const outcome = planHealthPause(loaded.facts, dates, current ?? undefined);
  if (outcome.allowed) {
    return {
      loaded,
      outcome: await withPaidDays(
        transaction,
        input,
        loaded,
        await withPausesAhead(transaction, input, loaded, outcome),
      ),
    };
  }
  const attended = lastAttendedOn(loaded.facts);
  throw new HealthPauseError(
    outcome.code,
    outcome.code === 'health_pause_attended' && attended !== null
      ? `Vino a clase el ${civilListDate(attended)}. Elige otro primer día.`
      : undefined,
  );
};

/** Every plan with the dates it has once the decision is made. */
export const planDatesAfter = (
  loaded: LoadedHealthPause,
  outcome: HealthPauseOutcome,
): Map<string, HealthPauseDates> => {
  const target = loaded.facts.plans.find(
    (plan) => plan.id === outcome.subscriptionId,
  )!;
  return new Map<string, HealthPauseDates>([
    ...loaded.facts.plans.map((plan) => [plan.id, plan] as const),
    ...outcome.movedPlans.map((plan) => [plan.id, plan] as const),
    [
      target.id,
      {
        startsOn: outcome.planStartsOn ?? target.startsOn,
        endsOn: outcome.planEndsOn,
      },
    ] as const,
  ]);
};
