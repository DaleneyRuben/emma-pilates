import type { Prisma } from '../../generated/prisma/client';
import { AuditActorKind, AuditOutcome } from '../../generated/prisma/client';
import type { AuditActor } from '../../system-identity/authentication/audit-actor';
import { addCivilDays, boliviaDate } from '../../time/bolivia-time';

/**
 * A voided sale ends its plan, and the pause goes with it, or it would keep
 * her from booking with a new one. The void already undid the rest and told
 * her.
 */
export const endHealthPausesOfVoidedPlan = async (
  transaction: Prisma.TransactionClient,
  input: {
    subscriptionId: string;
    previousEndsOn: Date;
    actor: AuditActor;
    now: Date;
  },
): Promise<void> => {
  const today = boliviaDate(input.now);
  const yesterday = addCivilDays(today, -1);
  const live = await transaction.healthPause.findMany({
    where: {
      subscriptionId: input.subscriptionId,
      deletedAt: null,
      endsOn: { gte: today },
    },
    select: { id: true, startsOn: true, endsOn: true },
  });
  for (const pause of live) {
    const started = pause.startsOn < today;
    await transaction.healthPause.update({
      where: { id: pause.id },
      data: {
        version: { increment: 1 },
        ...(started ? { endsOn: yesterday } : { deletedAt: input.now }),
      },
    });
    const event = started ? 'ended' : 'removed';
    await transaction.healthPauseChange.create({
      data: {
        healthPauseId: pause.id,
        kind: event,
        startsOnBefore: pause.startsOn,
        endsOnBefore: pause.endsOn,
        startsOnAfter: started ? pause.startsOn : null,
        endsOnAfter: started ? yesterday : null,
        planEndsOnBefore: input.previousEndsOn,
        planEndsOnAfter: yesterday,
        changedByAccountId: input.actor.accountId,
        changedAt: input.now,
      },
    });
    await transaction.auditRecord.create({
      data: {
        actionCode: `plan_pause.${event}`,
        outcome: AuditOutcome.SUCCEEDED,
        actorKind: AuditActorKind.ACCOUNT,
        actorAccountId: input.actor.accountId,
        actorRole: input.actor.role,
        impersonationId: input.actor.impersonationId,
        targetType: 'plan_pause',
        targetId: pause.id,
        correlationId: pause.id,
        occurredAt: input.now,
        metadata: { subscriptionId: input.subscriptionId, voided: true },
      },
    });
  }
};
