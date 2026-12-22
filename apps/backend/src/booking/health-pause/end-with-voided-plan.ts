import type { Prisma } from '../../generated/prisma/client';
import { AuditActorKind, AuditOutcome } from '../../generated/prisma/client';
import type { NotificationRecorder } from '../../notifications/prisma-notification-store';
import type { AuditActor } from '../../system-identity/authentication/audit-actor';
import { addCivilDays, boliviaDate } from '../../time/bolivia-time';
import { promoteWaitlistInTransaction } from '../commands/waitlist-promotion';
import { returnClasses } from './apply-health-pause-classes';
import { applyFreezeEffects } from './apply-health-pause-freezes';
import { writePlanDates, writeSaleMoves } from './apply-health-pause-plans';
import { planDatesAfter } from './decide-health-pause';
import {
  loadHealthPauseFacts,
  type LoadedHealthPause,
} from './load-health-pause';
import { HealthPauseError } from './health-pause-errors';
import {
  leavesPauseOutside,
  planHealthPause,
  planHealthPauseRemoval,
} from './plan-health-pause';
import { pauseAuditAction } from './pause-audit-action';
import { withoutHealthPause } from './without-health-pause';
import { loadHealthPause, type StoredHealthPause } from './stored-health-pause';

type Transaction = Prisma.TransactionClient;

// Where every plan and sale goes when the pause stops yesterday, or never
// happens. The void has the last word on the paused plan's own classes, so
// none of them can stop this.
const withoutTheRest = (
  loaded: LoadedHealthPause,
  current: StoredHealthPause,
  yesterday: Date,
) => {
  const facts = {
    ...loaded.facts,
    classes: [],
    otherPauses: [],
    plans: loaded.facts.plans.map((plan) => ({ ...plan, classesLeft: 1 })),
  };
  const outcome =
    current.startsOn > yesterday
      ? null
      : planHealthPause(
          facts,
          { startsOn: current.startsOn, endsOn: yesterday },
          current,
        );
  return outcome?.allowed === true
    ? {
        planDates: planDatesAfter(loaded, outcome),
        sales: outcome.movedSales,
      }
    : withoutHealthPause(facts, current.subscriptionId, []);
};

/**
 * A voided sale ends its plan, and the pause goes with it, or it would keep
 * her from booking with a new one. Called while the plan still counts, so the
 * plans and sales after it come back too. The void tells her. Answers whether
 * there was any.
 */
export const endHealthPausesOfVoidedPlan = async (
  transaction: Transaction,
  recordNotification: NotificationRecorder,
  input: {
    clientId: string;
    subscriptionId: string;
    actor: AuditActor;
    now: Date;
  },
): Promise<boolean> => {
  const { clientId, subscriptionId, actor, now } = input;
  const today = boliviaDate(now);
  const yesterday = addCivilDays(today, -1);
  const live = await transaction.healthPause.findMany({
    where: { subscriptionId, deletedAt: null, endsOn: { gte: today } },
    orderBy: { startsOn: 'desc' },
    select: { id: true },
  });
  for (const { id } of live) {
    const current = (await loadHealthPause(transaction, id))!;
    const loaded = await loadHealthPauseFacts(transaction, {
      clientId,
      since: current.startsOn,
      now,
      current,
    });
    const { planDates, sales } = withoutTheRest(loaded, current, yesterday);
    const started = current.startsOn < today;
    await transaction.healthPause.update({
      where: { id },
      data: {
        version: { increment: 1 },
        ...(started ? { endsOn: yesterday } : { deletedAt: now }),
      },
    });
    // One it had cut short has its days again: ending the Freeze comes next.
    if (!started) {
      await applyFreezeEffects(transaction, [], current, {
        pauseId: id,
        accountId: actor.accountId,
        audit: actor,
        now,
      });
    }
    await writePlanDates(transaction, loaded, planDates, now);
    await writeSaleMoves(transaction, loaded, sales, { pauseId: id, current });
    const uncovered = planHealthPauseRemoval({
      now,
      classes: loaded.facts.classes,
      plans: loaded.facts.plans.map((plan) => ({
        ...plan,
        ...planDates.get(plan.id),
      })),
    }).filter((item) => item.subscriptionId !== subscriptionId);
    await returnClasses(transaction, uncovered, current, {
      pauseId: id,
      clientId,
      accountId: actor.accountId,
      now,
    });
    const event = started ? 'ended' : 'removed';
    await transaction.healthPauseChange.create({
      data: {
        healthPauseId: id,
        kind: event,
        startsOnBefore: current.startsOn,
        endsOnBefore: current.endsOn,
        startsOnAfter: started ? current.startsOn : null,
        endsOnAfter: started ? yesterday : null,
        planEndsOnBefore: loaded.stored.get(subscriptionId)!.endsOn,
        planEndsOnAfter: yesterday,
        changedByAccountId: actor.accountId,
        changedAt: now,
      },
    });
    await transaction.auditRecord.create({
      data: {
        actionCode: pauseAuditAction(event),
        outcome: AuditOutcome.SUCCEEDED,
        actorKind: AuditActorKind.ACCOUNT,
        actorAccountId: actor.accountId,
        actorRole: actor.role,
        impersonationId: actor.impersonationId,
        targetType: 'plan_pause',
        targetId: id,
        correlationId: id,
        occurredAt: now,
        metadata: { subscriptionId, voided: true },
      },
    });
    for (const item of uncovered) {
      await promoteWaitlistInTransaction(
        transaction,
        loaded.sessionOf.get(item.bookingId)!,
        { now: () => now, recordNotification },
      );
    }
  }
  return live.length > 0;
};

/**
 * Once everything came back: a pause on a plan after the voided one must not
 * be left on days that plan no longer has. The voided plan's own go with it.
 */
export const refusePausesLeftOutside = async (
  transaction: Transaction,
  input: { clientId: string; subscriptionId: string; now: Date },
): Promise<void> => {
  const { facts, stored } = await loadHealthPauseFacts(transaction, {
    clientId: input.clientId,
    since: boliviaDate(input.now),
    now: input.now,
    current: null,
  });
  if (
    leavesPauseOutside(
      facts.otherPauses.filter(
        (pause) => pause.subscriptionId !== input.subscriptionId,
      ),
      stored,
      stored.get(input.subscriptionId)!.startsOn,
    )
  ) {
    throw new HealthPauseError('health_pause_other_outside_plan');
  }
};
