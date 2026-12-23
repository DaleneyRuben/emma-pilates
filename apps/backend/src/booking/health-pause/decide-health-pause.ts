import type { Prisma } from '../../generated/prisma/client';
import { civilListDate } from '../../time/list-moment';
import { lastAttendedOn } from './health-pause-blocker';
import { HealthPauseError } from './health-pause-errors';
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
  if (outcome.allowed) return { loaded, outcome };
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
      { startsOn: target.startsOn, endsOn: outcome.planEndsOn },
    ] as const,
  ]);
};
