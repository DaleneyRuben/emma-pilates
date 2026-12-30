import { randomUUID } from 'node:crypto';
import type { Prisma } from '../../generated/prisma/client';
import {
  AuditActorKind,
  AuditOutcome,
  FreezeState,
  PaymentMethod,
} from '../../generated/prisma/client';
import type { AuditActor } from '../../system-identity/authentication/audit-actor';
import { addCivilDays } from '../../time/bolivia-time';
import { pauseCarriedAction } from '../health-pause/absorbed-days';
import {
  addOpenDays,
  openDaysIn,
  type CivilRange,
  type ClosedDays,
} from '../studio-closures/closed-days';
import { readClosedDays } from '../studio-closures/read-closed-days';

type Transaction = Prisma.TransactionClient;

/** What a void reads to take the pause back to the plan it came from. */
export type CarriedPause = {
  kind: 'pause' | 'freeze';
  from: string;
  /** The row that kept its first days, when the new plan began inside it. */
  splitFrom: string | null;
  days: number;
  /** Days that stayed behind on a plan a sale had cut, and gave it nothing. */
  stayed?: number;
};

export type LivePause = CivilRange & {
  id: string;
  kind: CarriedPause['kind'];
  subscriptionId: string;
};

type NewPlan = {
  clientId: string;
  paymentId: string;
  subscriptionId: string;
  actor: AuditActor;
  now: Date;
};

export const loadLivePauses = async (
  transaction: Transaction,
  input: { clientId: string; since: Date; except: string },
): Promise<LivePause[]> => {
  const where = {
    clientId: input.clientId,
    subscriptionId: { not: input.except },
    deletedAt: null,
    endsOn: { gte: input.since },
  };
  const select = {
    id: true,
    subscriptionId: true,
    startsOn: true,
    endsOn: true,
  } as const;
  const pauses = await transaction.healthPause.findMany({ where, select });
  const freezes = await transaction.freeze.findMany({
    where: { ...where, state: FreezeState.APPROVED },
    select,
  });
  return [
    ...pauses.map((pause) => ({ ...pause, kind: 'pause' as const })),
    ...freezes.map((freeze) => ({ ...freeze, kind: 'freeze' as const })),
  ].sort((one, other) => one.startsOn.getTime() - other.startsOn.getTime());
};

const recordAudit = (
  transaction: Transaction,
  plan: NewPlan,
  record: {
    actionCode: string;
    targetType: string;
    targetId: string;
    metadata: Prisma.InputJsonObject;
  },
) =>
  transaction.auditRecord.create({
    data: {
      ...record,
      outcome: AuditOutcome.SUCCEEDED,
      actorKind: AuditActorKind.ACCOUNT,
      actorAccountId: plan.actor.accountId,
      actorRole: plan.actor.role,
      impersonationId: plan.actor.impersonationId,
      correlationId: plan.paymentId,
      occurredAt: plan.now,
    },
  });

type Move = { from: Date; planEndsOnBefore: Date; planEndsOn: Date };

const carryHealthPause = async (
  transaction: Transaction,
  plan: NewPlan,
  pause: LivePause,
  move: Move,
): Promise<string> => {
  const change = {
    planEndsOnBefore: move.planEndsOnBefore,
    planEndsOnAfter: move.planEndsOn,
    changedByAccountId: plan.actor.accountId,
    changedAt: plan.now,
  };
  if (pause.startsOn >= move.from) {
    await transaction.healthPause.update({
      where: { id: pause.id },
      data: {
        subscriptionId: plan.subscriptionId,
        changes: {
          create: {
            ...change,
            kind: 'changed',
            startsOnBefore: pause.startsOn,
            endsOnBefore: pause.endsOn,
            startsOnAfter: pause.startsOn,
            endsOnAfter: pause.endsOn,
          },
        },
      },
    });
    return pause.id;
  }
  const eve = addCivilDays(move.from, -1);
  const { note, grantedByAccountId, subscription } =
    await transaction.healthPause.update({
      where: { id: pause.id },
      data: { endsOn: eve, version: { increment: 1 } },
      select: {
        note: true,
        grantedByAccountId: true,
        subscription: { select: { endsOn: true } },
      },
    });
  await transaction.healthPauseChange.create({
    data: {
      ...change,
      healthPauseId: pause.id,
      kind: 'changed',
      startsOnBefore: pause.startsOn,
      endsOnBefore: pause.endsOn,
      startsOnAfter: pause.startsOn,
      endsOnAfter: eve,
      planEndsOnBefore: subscription.endsOn,
      planEndsOnAfter: subscription.endsOn,
    },
  });
  const rest = await transaction.healthPause.create({
    data: {
      clientId: plan.clientId,
      subscriptionId: plan.subscriptionId,
      startsOn: move.from,
      endsOn: pause.endsOn,
      note,
      requestKey: randomUUID(),
      grantedByAccountId,
      createdAt: plan.now,
      changes: {
        create: {
          ...change,
          kind: 'granted',
          startsOnAfter: move.from,
          endsOnAfter: pause.endsOn,
        },
      },
    },
    select: { id: true },
  });
  return rest.id;
};

const carryFreeze = async (
  transaction: Transaction,
  plan: NewPlan,
  pause: LivePause,
  move: Move,
): Promise<string> => {
  if (pause.startsOn >= move.from) {
    await transaction.freeze.update({
      where: { id: pause.id },
      data: { subscriptionId: plan.subscriptionId },
    });
    return pause.id;
  }
  const { reason, decidedByAccountId, decidedAt, auditRecordId } =
    await transaction.freeze.update({
      where: { id: pause.id },
      data: { endsOn: addCivilDays(move.from, -1) },
    });
  const rest = await transaction.freeze.create({
    data: {
      clientId: plan.clientId,
      subscriptionId: plan.subscriptionId,
      startsOn: move.from,
      endsOn: pause.endsOn,
      state: FreezeState.APPROVED,
      reason,
      decidedByAccountId,
      decidedAt,
      auditRecordId,
      createdAt: plan.now,
    },
    select: { id: true },
  });
  return rest.id;
};

/** The pauses a plan reaches, one after another, as each lengthens it. */
export const pausesReached = <Pause extends CivilRange>(
  plan: CivilRange,
  pauses: readonly Pause[],
  closed: ClosedDays,
): (Move & { pause: Pause; days: number })[] => {
  const reached: (Move & { pause: Pause; days: number })[] = [];
  let planEndsOn = plan.endsOn;
  for (const pause of pauses) {
    const from =
      pause.startsOn > plan.startsOn ? pause.startsOn : plan.startsOn;
    if (from > planEndsOn) continue;
    const days = openDaysIn({ startsOn: from, endsOn: pause.endsOn }, closed);
    const planEndsOnBefore = planEndsOn;
    planEndsOn = addOpenDays(planEndsOn, days, closed);
    reached.push({ pause, from, days, planEndsOnBefore, planEndsOn });
  }
  return reached;
};

// A plan holds one Freeze. The days of another count all the same, and it
// stays where it was.
export const holdsFreeze = async (
  transaction: Transaction,
  subscriptionId: string,
): Promise<boolean> =>
  (await transaction.freeze.count({
    where: {
      subscriptionId,
      deletedAt: null,
      state: { in: [FreezeState.REQUESTED, FreezeState.APPROVED] },
    },
  })) > 0;

/** Writes each pause on the plan that reached it; its end is not this one's. */
export const takePauses = async (
  transaction: Transaction,
  plan: NewPlan,
  reached: readonly (Move & {
    pause: LivePause;
    days: number;
    gaveNothing?: boolean;
  })[],
): Promise<void> => {
  const closed = await readClosedDays(transaction);
  for (const { pause, days, gaveNothing, ...move } of reached) {
    const stays =
      pause.kind === 'freeze' &&
      (await holdsFreeze(transaction, plan.subscriptionId));
    const carry = pause.kind === 'pause' ? carryHealthPause : carryFreeze;
    const id = stays ? pause.id : await carry(transaction, plan, pause, move);
    const metadata: CarriedPause = {
      kind: pause.kind,
      from: pause.subscriptionId,
      splitFrom: id === pause.id ? null : pause.id,
      days,
      ...(gaveNothing === true
        ? {
            stayed: openDaysIn(
              {
                startsOn: pause.startsOn,
                endsOn: addCivilDays(move.from, -1),
              },
              closed,
            ),
          }
        : {}),
    };
    await recordAudit(transaction, plan, {
      actionCode: pauseCarriedAction,
      targetType: pause.kind === 'pause' ? 'plan_pause' : 'freeze',
      targetId: id,
      metadata,
    });
  }
};

/**
 * She is away on the days of a pause whichever plan is running (booking
 * ADR-0010 and ADR-0017), so a paid plan that begins before one of them ends
 * takes the days left of it and is that much longer. A pause the new plan
 * begins inside of is split: its first days stay with the plan before.
 */
export const carryPausesToPlan = async (
  transaction: Transaction,
  plan: NewPlan,
): Promise<void> => {
  const { startsOn, endsOn, payment } =
    await transaction.subscription.findUniqueOrThrow({
      where: { id: plan.subscriptionId },
      select: {
        startsOn: true,
        endsOn: true,
        payment: { select: { method: true } },
      },
    });
  if (payment === null || payment.method === PaymentMethod.COURTESY) return;
  const reached = pausesReached(
    { startsOn, endsOn },
    await loadLivePauses(transaction, {
      clientId: plan.clientId,
      since: startsOn,
      except: plan.subscriptionId,
    }),
    await readClosedDays(transaction),
  );
  await takePauses(transaction, plan, reached);
  const last = reached.at(-1);
  if (last === undefined || last.planEndsOn <= endsOn) return;
  await transaction.subscription.update({
    where: { id: plan.subscriptionId },
    data: { endsOn: last.planEndsOn },
  });
};
