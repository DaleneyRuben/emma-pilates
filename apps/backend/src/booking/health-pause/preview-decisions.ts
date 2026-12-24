import { FreezeState, type Prisma } from '../../generated/prisma/client';
import { decideHealthPause, planDatesAfter } from './decide-health-pause';
import type { HealthPauseDecision } from './describe-health-pause';
import { datesOnceEnded } from './end-health-pause';
import type { HealthPauseDates } from './plan-health-pause';
import { decideHealthPauseRemoval } from './remove-health-pause';
import type { StoredHealthPause } from './stored-health-pause';

type Transaction = Prisma.TransactionClient;

export const decideDates = async (
  transaction: Transaction,
  input: {
    action: 'grant' | 'change' | 'end';
    clientId: string;
    dates: HealthPauseDates;
    current: StoredHealthPause | null;
    now: Date;
  },
): Promise<HealthPauseDecision> => {
  const { loaded, outcome } = await decideHealthPause(transaction, input);
  const { facts } = loaded;
  const already = new Set(
    (input.current?.freezeEffects ?? []).map((effect) => effect.freezeId),
  );
  return {
    ...input,
    loaded,
    subscriptionId: outcome.subscriptionId,
    planDates: planDatesAfter(loaded, outcome),
    saleStarts: new Map([
      ...facts.sales.map((sale) => [sale.id, sale.startsOn] as const),
      ...outcome.movedSales.map((sale) => [sale.id, sale.startsOn] as const),
    ]),
    returns: outcome.returned,
    freezes: outcome.freezes
      .filter((effect) => !already.has(effect.id))
      .map((effect) => {
        const freeze = facts.freezes.find((item) => item.id === effect.id)!;
        return {
          startsOn: freeze.startsOn,
          endsOn: freeze.endsOn,
          effect:
            effect.effect === 'shortened'
              ? ('shortened' as const)
              : freeze.state === 'requested'
                ? ('request_withdrawn' as const)
                : ('removed' as const),
          endsOnAfter: effect.effect === 'shortened' ? effect.endsOn : null,
        };
      }),
  };
};

const decideRemoval = async (
  transaction: Transaction,
  current: StoredHealthPause,
  now: Date,
): Promise<HealthPauseDecision> => {
  const { loaded, freezes, planDates, sales, returns } =
    await decideHealthPauseRemoval(transaction, current, now);
  return {
    action: 'remove',
    clientId: current.clientId,
    now,
    dates: current,
    current,
    subscriptionId: current.subscriptionId,
    loaded,
    planDates,
    saleStarts: new Map(sales.map((sale) => [sale.id, sale.startsOn])),
    returns,
    freezes: freezes
      .filter((effect) => effect.stateBefore === FreezeState.APPROVED)
      .map((effect) => ({
        startsOn: effect.freeze.startsOn,
        endsOn: effect.endsOnBefore,
        effect: 'restored' as const,
        endsOnAfter: effect.endsOnBefore,
      })),
  };
};

/** «Terminar» on one row. */
export const decideEnd = (
  transaction: Transaction,
  current: StoredHealthPause,
  now: Date,
): Promise<HealthPauseDecision> => {
  const dates = datesOnceEnded(current, now);
  return dates === null
    ? decideRemoval(transaction, current, now)
    : decideDates(transaction, {
        action: 'end',
        clientId: current.clientId,
        dates,
        current,
        now,
      });
};
