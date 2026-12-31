import type { Prisma } from '../../generated/prisma/client';
import {
  AuditActorKind,
  AuditOutcome,
  FreezeState,
  PaymentState,
  PurchaseIntentState,
} from '../../generated/prisma/client';
import type { AuditActor } from '../../system-identity/authentication/audit-actor';
import { recordFreezeAudit } from '../health-pause/apply-health-pause-freezes';
import { eraseNoteOfRemoved } from '../health-pause/erase-health-pause-note';
import { pauseAuditAction } from '../health-pause/pause-audit-action';
import { addCivilDays } from '../../time/bolivia-time';
import {
  openDaysIn,
  type CivilRange,
  type ClosedDays,
} from '../studio-closures/closed-days';
import { holdsFreeze, type LivePause } from './carry-pauses';

type Transaction = Prisma.TransactionClient;

export type PauseAhead = LivePause & { clientId: string };

export type MovedPlan = CivilRange & {
  id: string;
  clientId: string;
  paid: boolean;
  previousEndsOn: Date;
};

/**
 * Every live pause, granted for health or an approved Freeze, of the Clients
 * with a Plan that has not started. In SQL, as the Plans themselves are read.
 */
export const readPausesOfPlansAhead = (
  transaction: Pick<Transaction, '$queryRaw'>,
  { notStartedAfter }: { notStartedAfter: Date },
): Promise<PauseAhead[]> => transaction.$queryRaw<PauseAhead[]>`
    SELECT pause.kind, pause.id, pause.client_id AS "clientId",
           pause.subscription_id AS "subscriptionId",
           pause.starts_on AS "startsOn", pause.ends_on AS "endsOn"
      FROM (
        SELECT 'pause' AS kind, id, client_id, subscription_id, starts_on, ends_on
          FROM booking.health_pauses WHERE deleted_at IS NULL
        UNION ALL
        SELECT 'freeze', id, client_id, subscription_id, starts_on, ends_on
          FROM booking.freezes
         WHERE deleted_at IS NULL AND state = 'approved'
      ) AS pause
     WHERE pause.client_id IN (
             SELECT client_id FROM booking.subscriptions
              WHERE state = 'active' AND NOT ended_by_void
                AND starts_on > ${notStartedAfter}::date)
     ORDER BY pause.starts_on, pause.id`;

type Settlement = {
  pause: PauseAhead;
  /** The Plan it was on, with its new days. */
  own: MovedPlan;
  /** The Plan that covers it now; none when they all start after it. */
  plan: MovedPlan | undefined;
  startsOn: Date;
};

const civil = (date: Date): string => date.toISOString().slice(0, 10);

const ofUnconfirmedSale = {
  days: { gt: 0 },
  OR: [
    { payment: { state: PaymentState.PENDING } },
    { purchaseIntent: { state: PurchaseIntentState.OPEN } },
    { purchaseIntent: { payment: { state: PaymentState.PENDING } } },
  ],
};

/**
 * What nobody confirmed yet keeps, of the days this pause moved it, only
 * those still paused: it would start late if the Plan before it were voided.
 */
const shortenSaleMoves = async (
  transaction: Transaction,
  { pause, plan, startsOn }: Pick<Settlement, 'pause' | 'plan' | 'startsOn'>,
  closed: ClosedDays,
): Promise<void> => {
  const end = plan === undefined ? pause.endsOn : addCivilDays(startsOn, -1);
  if (end < pause.startsOn) return;
  const left = openDaysIn({ startsOn: pause.startsOn, endsOn: end }, closed);
  const select = { id: true, days: true } as const;
  const kept = (days: number) => ({ days: Math.max(0, days - left) });
  if (pause.kind === 'pause') {
    const moves = await transaction.healthPauseSaleMove.findMany({
      where: { healthPauseId: pause.id, ...ofUnconfirmedSale },
      select,
    });
    for (const { id, days } of moves) {
      await transaction.healthPauseSaleMove.update({
        where: { id },
        data: kept(days),
      });
    }
    return;
  }
  const moves = await transaction.freezeMove.findMany({
    where: { freezeId: pause.id, ...ofUnconfirmedSale },
    select,
  });
  for (const { id, days } of moves) {
    await transaction.freezeMove.update({ where: { id }, data: kept(days) });
  }
};

const settleHealthPause = async (
  transaction: Transaction,
  { pause, own, plan, startsOn }: Settlement,
  { actor, now, closed }: { actor: AuditActor; now: Date; closed: ClosedDays },
): Promise<void> => {
  await shortenSaleMoves(transaction, { pause, plan, startsOn }, closed);
  const event = plan === undefined ? 'removed' : 'changed';
  await transaction.healthPause.update({
    where: { id: pause.id },
    data: {
      version: { increment: 1 },
      ...(plan === undefined
        ? { deletedAt: now }
        : { startsOn, subscriptionId: plan.id }),
    },
  });
  if (plan === undefined) await eraseNoteOfRemoved(transaction, pause);
  const planEndsOn = (plan ?? own).endsOn;
  // Passing whole to another Plan changes none of its days.
  if (plan === undefined || startsOn.getTime() !== pause.startsOn.getTime()) {
    await transaction.healthPauseChange.create({
      data: {
        healthPauseId: pause.id,
        kind: event,
        startsOnBefore: pause.startsOn,
        endsOnBefore: pause.endsOn,
        startsOnAfter: plan === undefined ? null : startsOn,
        endsOnAfter: plan === undefined ? null : pause.endsOn,
        planEndsOnBefore: own.previousEndsOn,
        planEndsOnAfter: planEndsOn,
        changedByAccountId: actor.accountId,
        changedAt: now,
      },
    });
  }
  await transaction.auditRecord.create({
    data: {
      actionCode: pauseAuditAction(event),
      outcome: AuditOutcome.SUCCEEDED,
      actorKind: AuditActorKind.ACCOUNT,
      actorAccountId: actor.accountId,
      actorRole: actor.role,
      impersonationId: actor.impersonationId,
      targetType: 'plan_pause',
      targetId: pause.id,
      correlationId: pause.id,
      occurredAt: now,
      metadata: {
        subscriptionId: (plan ?? own).id,
        startsOn: civil(startsOn),
        endsOn: civil(pause.endsOn),
        planEndsOn: civil(own.previousEndsOn),
        planEndsOnAfter: civil(planEndsOn),
      },
    },
  });
};

const settleFreeze = async (
  transaction: Transaction,
  { pause, own, plan, startsOn }: Settlement,
  { actor, now, closed }: { actor: AuditActor; now: Date; closed: ClosedDays },
): Promise<void> => {
  await shortenSaleMoves(transaction, { pause, plan, startsOn }, closed);
  const freeze = { id: pause.id, subscriptionId: own.id };
  const audit = { pauseId: pause.id, audit: actor, now };
  if (plan === undefined) {
    const auditRecordId = await recordFreezeAudit(
      transaction,
      freeze,
      'freeze.withdrawn',
      { ...audit, planEndsOn: own.endsOn },
    );
    await transaction.freeze.update({
      where: { id: pause.id },
      data: {
        state: FreezeState.WITHDRAWN,
        decidedByAccountId: actor.accountId,
        decidedAt: now,
        auditRecordId,
      },
    });
    return;
  }
  // A Plan holds one Freeze: the days of another count, and it stays.
  const stays = plan.id === own.id || (await holdsFreeze(transaction, plan.id));
  await transaction.freeze.update({
    where: { id: pause.id },
    data: { startsOn, ...(stays ? {} : { subscriptionId: plan.id }) },
  });
  if (startsOn.getTime() !== pause.startsOn.getTime()) {
    await recordFreezeAudit(transaction, freeze, 'freeze.shortened', audit);
  }
};

/**
 * A Plan moved to the new Opening Date leaves behind the paused days before
 * it, which nobody could use: a pause keeps only the days inside the Plan, so
 * it can still be ended or changed, and one with none left is taken off.
 */
export const settlePausesAtOpening = async (
  transaction: Transaction,
  input: {
    pauses: readonly PauseAhead[];
    actor: AuditActor;
    now: Date;
    closed: ClosedDays;
  },
  plans: readonly MovedPlan[],
): Promise<void> => {
  const ordered = [...plans].sort(
    (one, other) => one.startsOn.getTime() - other.startsOn.getTime(),
  );
  for (const pause of input.pauses) {
    const own = plans.find(({ id }) => id === pause.subscriptionId);
    if (own === undefined) continue;
    const plan = ordered.find(
      ({ clientId, paid, startsOn, endsOn }) =>
        paid &&
        clientId === pause.clientId &&
        startsOn <= pause.endsOn &&
        pause.startsOn <= endsOn,
    );
    // One that lay beyond a Plan a renewal cut is on no Plan's days.
    if (plan === undefined && pause.startsOn > own.endsOn) continue;
    const startsOn =
      plan !== undefined && plan.startsOn > pause.startsOn
        ? plan.startsOn
        : pause.startsOn;
    if (
      plan?.id === own.id &&
      startsOn.getTime() === pause.startsOn.getTime()
    ) {
      continue;
    }
    const settle = pause.kind === 'pause' ? settleHealthPause : settleFreeze;
    await settle(transaction, { pause, own, plan, startsOn }, input);
  }
};
