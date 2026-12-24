import type { Prisma } from '../../generated/prisma/client';
import { AuditActorKind, AuditOutcome } from '../../generated/prisma/client';
import type { NotificationRecorder } from '../../notifications/prisma-notification-store';
import type { AuditActor } from '../../system-identity/authentication/audit-actor';
import { promoteWaitlistInTransaction } from '../commands/waitlist-promotion';
import { closeWaitlistInsideFreeze } from '../payments/freeze-approval';
import { carryPausesAhead } from '../payments/carry-pauses-ahead';
import { isBrought, planDatesAfter } from './decide-health-pause';
import { countClassesAgain, returnClasses } from './apply-health-pause-classes';
import { applyFreezeEffects } from './apply-health-pause-freezes';
import {
  writePlanDates,
  writeSaleMoves,
  type PlanDates,
} from './apply-health-pause-plans';
import {
  recordHealthPauseNotices,
  type HealthPauseEvent,
} from './health-pause-notices';
import type { LoadedHealthPause } from './load-health-pause';
import type {
  HealthPauseDates,
  HealthPauseOutcome,
  HealthPauseReturn,
} from './plan-health-pause';
import { recoverFounderPlace } from './recover-founder';
import { pauseAuditAction } from './pause-audit-action';
import type { StoredHealthPause } from './stored-health-pause';

type Transaction = Prisma.TransactionClient;

export type Actor = { accountId: string; audit: AuditActor };

type PauseRow = HealthPauseDates & {
  id: string;
  clientId: string;
  subscriptionId: string;
  version: number;
};

const civil = (date: Date): string => date.toISOString().slice(0, 10);

/** What follows every decision, once the pause row says the new dates. */
export const settleHealthPause = async (
  transaction: Transaction,
  recordNotification: NotificationRecorder,
  input: {
    event: HealthPauseEvent;
    pause: PauseRow;
    current: StoredHealthPause | null;
    loaded: LoadedHealthPause;
    planDates: PlanDates;
    returns: readonly HealthPauseReturn[];
    /** Nobody hears that only the note changed. */
    tell: boolean;
    /** The normal pause a removal gives back. */
    back?: HealthPauseDates | null;
    actor: Actor;
    now: Date;
  },
): Promise<void> => {
  const { event, pause, current, loaded, returns, actor, now } = input;
  const shared = {
    pauseId: pause.id,
    clientId: pause.clientId,
    accountId: actor.accountId,
    now,
  };
  await returnClasses(transaction, returns, current, shared);
  await countClassesAgain(transaction, returns, current, shared);
  if (event !== 'removed') {
    await closeWaitlistInsideFreeze(transaction, {
      clientId: pause.clientId,
      startsOn: pause.startsOn,
      endsOn: pause.endsOn,
      decidedAt: now,
    });
  }
  const planEndsOnBefore = loaded.stored.get(
    current?.subscriptionId ?? pause.subscriptionId,
  )!.endsOn;
  const planEndsOnAfter = input.planDates.get(pause.subscriptionId)!.endsOn;
  await transaction.healthPauseChange.create({
    data: {
      healthPauseId: pause.id,
      kind: event,
      startsOnBefore: current?.startsOn ?? null,
      endsOnBefore: current?.endsOn ?? null,
      startsOnAfter: event === 'removed' ? null : pause.startsOn,
      endsOnAfter: event === 'removed' ? null : pause.endsOn,
      planEndsOnBefore,
      planEndsOnAfter,
      changedByAccountId: actor.audit.accountId,
      changedAt: now,
    },
  });
  // The note stays out: an audit record is read by more people than it.
  await transaction.auditRecord.create({
    data: {
      actionCode: pauseAuditAction(event),
      outcome: AuditOutcome.SUCCEEDED,
      actorKind: AuditActorKind.ACCOUNT,
      actorAccountId: actor.audit.accountId,
      actorRole: actor.audit.role,
      impersonationId: actor.audit.impersonationId,
      targetType: 'plan_pause',
      targetId: pause.id,
      correlationId: pause.id,
      occurredAt: now,
      metadata: {
        subscriptionId: pause.subscriptionId,
        startsOn: civil(pause.startsOn),
        endsOn: civil(pause.endsOn),
        planEndsOn: civil(planEndsOnBefore),
        planEndsOnAfter: civil(planEndsOnAfter),
      },
    },
  });
  if (event !== 'removed') {
    await recoverFounderPlace(transaction, recordNotification, {
      clientId: pause.clientId,
      plans: loaded.facts.plans,
      planDates: input.planDates,
      correlationId: pause.id,
      actor,
      now,
    });
  }
  await recordHealthPauseNotices(transaction, recordNotification, {
    event,
    pause,
    tell: input.tell,
    back: input.back,
    actor: actor.audit,
    now,
  });
  // Last, so the seats she leaves are offered with the pause in place.
  const already = new Set(
    (current?.returnedClasses ?? []).map((item) => item.bookingId),
  );
  const sessions = new Set(
    returns
      .filter(
        (item) => item.cause === 'cancelled' && !already.has(item.bookingId),
      )
      .map((item) => loaded.sessionOf.get(item.bookingId)!),
  );
  for (const sessionId of sessions) {
    await promoteWaitlistInTransaction(transaction, sessionId, {
      now: () => now,
      recordNotification,
    });
  }
};

export const applyHealthPause = async (
  transaction: Transaction,
  recordNotification: NotificationRecorder,
  input: {
    event: HealthPauseEvent;
    pause: PauseRow;
    current: StoredHealthPause | null;
    loaded: LoadedHealthPause;
    outcome: HealthPauseOutcome;
    /** Nobody hears that only the note changed. */
    tell: boolean;
    actor: Actor;
    now: Date;
  },
): Promise<void> => {
  const { pause, current, loaded, outcome, actor, now } = input;
  const planDates = planDatesAfter(loaded, outcome);
  await writePlanDates(transaction, loaded, planDates, now);
  await writeSaleMoves(transaction, loaded, outcome.movedSales, {
    pauseId: pause.id,
    current,
  });
  await applyFreezeEffects(transaction, outcome.freezes, current, {
    pauseId: pause.id,
    accountId: actor.accountId,
    audit: actor.audit,
    now,
  });
  await carryPausesAhead(transaction, {
    clientId: pause.clientId,
    actor: actor.audit,
    now,
    countedFrom: outcome.endsOnBeforeAhead,
    counted: true,
    brought: isBrought(loaded, outcome) ? pause.id : undefined,
  });
  await settleHealthPause(transaction, recordNotification, {
    ...input,
    planDates,
    returns: outcome.returned,
  });
};
