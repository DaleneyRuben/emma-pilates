import {
  FreezeState,
  Prisma,
  type PrismaClient,
} from '../../generated/prisma/client';
import { addCivilDays, boliviaDate } from '../../time/bolivia-time';
import { decideHealthPause, planDatesAfter } from './decide-health-pause';
import {
  describeHealthPause,
  type HealthPauseDecision,
} from './describe-health-pause';
import {
  requireStartWithinReach,
  type HealthPauseRole,
} from './earliest-start';
import { HealthPauseError } from './health-pause-errors';
import type { HealthPauseDates } from './plan-health-pause';
import { decideHealthPauseRemoval } from './remove-health-pause';
import { loadHealthPause, type StoredHealthPause } from './stored-health-pause';

type Transaction = Prisma.TransactionClient;

const decideDates = async (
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
  const { loaded, freezes, planDates, returns } =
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
    saleStarts: new Map(
      loaded.facts.sales.map((sale) => [sale.id, sale.startsOn]),
    ),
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

/** What each decision would do, worked out by the code that does it. */
export const createHealthPausePreviews = (
  prisma: PrismaClient,
  now: () => Date,
) => {
  const reading = <Result>(
    work: (transaction: Transaction) => Promise<Result>,
  ) =>
    prisma.$transaction(work, {
      isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead,
    });
  const requirePause = async (transaction: Transaction, id: string) => {
    const current = await loadHealthPause(transaction, id);
    if (current === null) throw new HealthPauseError('health_pause_not_found');
    return current;
  };

  return {
    grant: (
      command: HealthPauseDates & { clientId: string },
      role: HealthPauseRole,
    ) =>
      reading(async (transaction) => {
        const { clientId, ...dates } = command;
        const instant = now();
        requireStartWithinReach({
          role,
          startsOn: dates.startsOn,
          currentStartsOn: null,
          now: instant,
        });
        const client = await transaction.client.findFirst({
          where: { id: clientId, deletedAt: null },
          select: { id: true },
        });
        if (client === null) {
          throw new HealthPauseError('health_pause_client_not_found');
        }
        return describeHealthPause(
          transaction,
          await decideDates(transaction, {
            action: 'grant',
            clientId,
            dates,
            current: null,
            now: instant,
          }),
        );
      }),
    change: (
      command: HealthPauseDates & { id: string },
      role: HealthPauseRole,
    ) =>
      reading(async (transaction) => {
        const { id, ...dates } = command;
        const current = await requirePause(transaction, id);
        const instant = now();
        requireStartWithinReach({
          role,
          startsOn: dates.startsOn,
          currentStartsOn: current.startsOn,
          now: instant,
        });
        return describeHealthPause(
          transaction,
          await decideDates(transaction, {
            action: 'change',
            clientId: current.clientId,
            dates,
            current,
            now: instant,
          }),
        );
      }),
    end: (command: { id: string }) =>
      reading(async (transaction) => {
        const current = await requirePause(transaction, command.id);
        const instant = now();
        const today = boliviaDate(instant);
        if (current.endsOn < today) {
          throw new HealthPauseError('health_pause_already_ended');
        }
        return describeHealthPause(
          transaction,
          current.startsOn < today
            ? await decideDates(transaction, {
                action: 'end',
                clientId: current.clientId,
                dates: {
                  startsOn: current.startsOn,
                  endsOn: addCivilDays(today, -1),
                },
                current,
                now: instant,
              })
            : await decideRemoval(transaction, current, instant),
        );
      }),
  };
};
