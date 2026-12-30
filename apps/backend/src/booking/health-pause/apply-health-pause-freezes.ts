import { randomUUID } from 'node:crypto';
import type { Prisma } from '../../generated/prisma/client';
import {
  AuditActorKind,
  AuditOutcome,
  BookingState,
  FreezeState,
} from '../../generated/prisma/client';
import { settleReviewNotices } from '../../notifications/prisma-notification-store';
import type { AuditActor } from '../../system-identity/authentication/audit-actor';
import {
  addCivilDays,
  boliviaDate,
  boliviaInstant,
} from '../../time/bolivia-time';
import type { HealthPauseFreezeEffect } from './plan-health-pause';
import { stillShortened, type StoredHealthPause } from './stored-health-pause';

type Transaction = Prisma.TransactionClient;

type Input = {
  pauseId: string;
  accountId: string;
  audit: AuditActor;
  now: Date;
};

/** `pauseId` ties it to what caused it. */
export const recordFreezeAudit = async (
  transaction: Transaction,
  freeze: { id: string; subscriptionId: string },
  actionCode: 'freeze.withdrawn' | 'freeze.shortened' | 'freeze.restored',
  input: Pick<Input, 'pauseId' | 'audit' | 'now'> & {
    /** The plan's end without the days taken off, for the history. */
    planEndsOn?: Date;
  },
): Promise<string> => {
  const id = randomUUID();
  await transaction.auditRecord.create({
    data: {
      id,
      actionCode,
      outcome: AuditOutcome.SUCCEEDED,
      actorKind: AuditActorKind.ACCOUNT,
      actorAccountId: input.audit.accountId,
      actorRole: input.audit.role,
      impersonationId: input.audit.impersonationId,
      targetType: 'freeze',
      targetId: freeze.id,
      correlationId: input.pauseId,
      occurredAt: input.now,
      metadata: {
        subscriptionId: freeze.subscriptionId,
        ...(input.planEndsOn === undefined
          ? {}
          : { planEndsOn: input.planEndsOn.toISOString().slice(0, 10) }),
      },
    },
  });
  return id;
};

/** Withdraws or shortens what the pause met, and undoes an old shortening. */
export const applyFreezeEffects = async (
  transaction: Transaction,
  effects: readonly HealthPauseFreezeEffect[],
  current: StoredHealthPause | null,
  input: Input,
): Promise<void> => {
  const shortened = (current?.freezeEffects ?? []).filter(
    (effect) => current !== null && stillShortened(current, effect),
  );
  for (const effect of effects) {
    const freeze = await transaction.freeze.findUniqueOrThrow({
      where: { id: effect.id },
      select: {
        id: true,
        subscriptionId: true,
        state: true,
        endsOn: true,
        decidedByAccountId: true,
        decidedAt: true,
      },
    });
    const before = shortened.find((item) => item.freezeId === effect.id);
    const endsOn =
      effect.effect === 'shortened'
        ? effect.endsOn
        : (before?.endsOnBefore ?? freeze.endsOn);
    if (
      effect.effect === 'shortened' &&
      endsOn.getTime() === freeze.endsOn.getTime()
    ) {
      continue;
    }
    if (before === undefined) {
      await transaction.healthPauseFreezeEffect.create({
        data: {
          healthPauseId: input.pauseId,
          freezeId: freeze.id,
          effect: effect.effect,
          stateBefore: freeze.state,
          endsOnBefore: freeze.endsOn,
          decidedByAccountIdBefore: freeze.decidedByAccountId,
          decidedAtBefore: freeze.decidedAt,
          createdAt: input.now,
        },
      });
    } else {
      await transaction.healthPauseFreezeEffect.update({
        where: { id: before.id },
        data: { effect: effect.effect },
      });
    }
    const withdrawn = effect.effect === 'withdrawn';
    await transaction.freeze.update({
      where: { id: freeze.id },
      data: {
        endsOn,
        ...(withdrawn
          ? {
              state: FreezeState.WITHDRAWN,
              decidedByAccountId: input.accountId,
              decidedAt: input.now,
              auditRecordId: await recordFreezeAudit(
                transaction,
                freeze,
                'freeze.withdrawn',
                input,
              ),
            }
          : {}),
      },
    });
    if (withdrawn) {
      await settleReviewNotices(transaction, {
        businessEventKey: `freeze-requested:${freeze.id}`,
        settledAt: input.now,
      });
    } else {
      await recordFreezeAudit(transaction, freeze, 'freeze.shortened', input);
    }
  }
  const touched = new Set(effects.map((effect) => effect.id));
  for (const effect of shortened) {
    if (touched.has(effect.freezeId)) continue;
    await restore(transaction, effect, input);
  }
};

const restore = async (
  transaction: Transaction,
  effect: StoredHealthPause['freezeEffects'][number],
  input: Input,
): Promise<void> => {
  // The history reads the approval's own record again.
  const approval =
    effect.effect === 'withdrawn'
      ? await transaction.auditRecord.findFirst({
          where: { actionCode: 'freeze.approved', targetId: effect.freezeId },
          orderBy: { occurredAt: 'desc' },
          select: { id: true },
        })
      : null;
  await transaction.freeze.update({
    where: { id: effect.freezeId },
    data: {
      endsOn: effect.endsOnBefore,
      ...(effect.effect === 'withdrawn'
        ? {
            state: effect.stateBefore,
            decidedByAccountId: effect.decidedByAccountIdBefore,
            decidedAt: effect.decidedAtBefore,
            auditRecordId: approval?.id ?? null,
          }
        : {}),
    },
  });
  await transaction.healthPauseFreezeEffect.update({
    where: { id: effect.id },
    data: { restoredAt: input.now },
  });
  await recordFreezeAudit(
    transaction,
    { id: effect.freezeId, subscriptionId: effect.freeze.subscriptionId },
    'freeze.restored',
    input,
  );
};

/**
 * The Freezes «Quitar pausa» gives back: approved, not begun before today, no
 * class booked on their days meanwhile, no other Freeze asked for since and no
 * other health pause there.
 */
export const restorableFreezes = async (
  transaction: Transaction,
  current: StoredHealthPause,
  now: Date,
): Promise<StoredHealthPause['freezeEffects']> => {
  const restorable: StoredHealthPause['freezeEffects'] = [];
  for (const effect of current.freezeEffects) {
    const { startsOn, subscriptionId } = effect.freeze;
    if (
      effect.effect !== 'withdrawn' ||
      effect.stateBefore !== FreezeState.APPROVED ||
      startsOn < boliviaDate(now)
    ) {
      continue;
    }
    const [planBegins, booked, counted, pausedAgain] = await Promise.all([
      // A new Opening Date may have moved the plan past its Freeze.
      transaction.subscription.count({
        where: { id: subscriptionId, startsOn: { lte: startsOn } },
      }),
      transaction.booking.count({
        where: {
          clientId: current.clientId,
          state: BookingState.BOOKED,
          session: {
            startsAt: {
              gte: boliviaInstant(startsOn, 0),
              lt: boliviaInstant(addCivilDays(effect.endsOnBefore, 1), 0),
            },
          },
        },
      }),
      transaction.freeze.count({
        where: {
          subscriptionId,
          deletedAt: null,
          state: { in: [FreezeState.REQUESTED, FreezeState.APPROVED] },
        },
      }),
      transaction.healthPause.count({
        where: {
          clientId: current.clientId,
          id: { not: current.id },
          deletedAt: null,
          startsOn: { lte: effect.endsOnBefore },
          endsOn: { gte: startsOn },
        },
      }),
    ]);
    if (planBegins > 0 && booked === 0 && counted === 0 && pausedAgain === 0)
      restorable.push(effect);
  }
  return restorable;
};

export const restoreFreezes = async (
  transaction: Transaction,
  effects: StoredHealthPause['freezeEffects'],
  input: Input,
): Promise<void> => {
  for (const effect of effects) await restore(transaction, effect, input);
};
