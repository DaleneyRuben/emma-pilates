import type { Prisma } from '../../generated/prisma/client';
import {
  AuditActorKind,
  AuditOutcome,
  FreezeState,
} from '../../generated/prisma/client';
import { settleReviewNotices } from '../../notifications/prisma-notification-store';
import type { AuditActor } from '../../system-identity/authentication/audit-actor';
import { addCivilDays } from '../../time/bolivia-time';
import { pauseCarriedAction } from '../health-pause/absorbed-days';
import type { CivilRange } from '../studio-closures/closed-days';
import type { CarriedPause } from './carry-pauses';

type Transaction = Prisma.TransactionClient;

type VoidedPlan = {
  clientId: string;
  paymentId: string;
  subscriptionId: string;
  actor: AuditActor;
  now: Date;
};

type Row = CivilRange & { id: string };

const rowSelect = { id: true, startsOn: true, endsOn: true } as const;

const isCarried = (value: unknown): value is CarriedPause =>
  typeof value === 'object' &&
  value !== null &&
  typeof (value as CarriedPause).from === 'string' &&
  typeof (value as CarriedPause).days === 'number';

const continues = (first: Row, rest: Row): boolean =>
  addCivilDays(first.endsOn, 1).getTime() === rest.startsOn.getTime();

const handBackHealthPause = async (
  transaction: Transaction,
  plan: VoidedPlan,
  pause: Row,
  carried: CarriedPause,
): Promise<void> => {
  const { endsOn: planEndsOn } =
    await transaction.subscription.findUniqueOrThrow({
      where: { id: carried.from },
      select: { endsOn: true },
    });
  const change = {
    planEndsOnBefore: planEndsOn,
    planEndsOnAfter: planEndsOn,
    changedByAccountId: plan.actor.accountId,
    changedAt: plan.now,
  };
  const first =
    carried.splitFrom === null
      ? null
      : await transaction.healthPause.findFirst({
          where: { id: carried.splitFrom, deletedAt: null },
          select: rowSelect,
        });
  if (first === null || !continues(first, pause)) {
    await transaction.healthPause.update({
      where: { id: pause.id },
      data: {
        subscriptionId: carried.from,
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
    return;
  }
  // The rest goes first: two live pauses of hers never cross.
  await transaction.healthPause.update({
    where: { id: pause.id },
    data: {
      deletedAt: plan.now,
      version: { increment: 1 },
      changes: {
        create: {
          ...change,
          kind: 'removed',
          startsOnBefore: pause.startsOn,
          endsOnBefore: pause.endsOn,
        },
      },
    },
  });
  await transaction.healthPause.update({
    where: { id: first.id },
    data: {
      endsOn: pause.endsOn,
      version: { increment: 1 },
      changes: {
        create: {
          ...change,
          kind: 'changed',
          startsOnBefore: first.startsOn,
          endsOnBefore: first.endsOn,
          startsOnAfter: first.startsOn,
          endsOnAfter: pause.endsOn,
        },
      },
    },
  });
  await transaction.healthPauseReturnedClass.updateMany({
    where: { healthPauseId: pause.id },
    data: { healthPauseId: first.id },
  });
};

/**
 * The history of a pause handed back says the end its plan has once the void
 * gave the plan its days: when the pause went back, the plan was still cut.
 */
export const settleHandedBackEnds = async (
  transaction: Transaction,
  { clientId, now }: Pick<VoidedPlan, 'clientId' | 'now'>,
): Promise<void> => {
  const changes = await transaction.healthPauseChange.findMany({
    where: { changedAt: now, healthPause: { clientId, deletedAt: null } },
    select: {
      id: true,
      healthPause: { select: { subscription: { select: { endsOn: true } } } },
    },
  });
  for (const { id, healthPause } of changes) {
    await transaction.healthPauseChange.update({
      where: { id },
      data: { planEndsOnAfter: healthPause.subscription.endsOn },
    });
  }
};

// She may have asked for another once this one had left her plan. A plan holds
// one Freeze (booking ADR-0010): the approved one is back, so the request goes.
const withdrawRequest = async (
  transaction: Transaction,
  { actor, now }: VoidedPlan,
  subscriptionId: string,
): Promise<void> => {
  const request = await transaction.freeze.findFirst({
    where: { subscriptionId, deletedAt: null, state: FreezeState.REQUESTED },
    select: { id: true, subscription: { select: { endsOn: true } } },
  });
  if (request === null) return;
  const { id: auditRecordId } = await transaction.auditRecord.create({
    data: {
      actionCode: 'freeze.withdrawn',
      outcome: AuditOutcome.SUCCEEDED,
      actorKind: AuditActorKind.ACCOUNT,
      actorAccountId: actor.accountId,
      actorRole: actor.role,
      impersonationId: actor.impersonationId,
      targetType: 'freeze',
      targetId: request.id,
      correlationId: request.id,
      occurredAt: now,
      metadata: {
        subscriptionId,
        planEndsOn: request.subscription.endsOn.toISOString().slice(0, 10),
      },
    },
    select: { id: true },
  });
  await transaction.freeze.update({
    where: { id: request.id },
    data: {
      state: FreezeState.WITHDRAWN,
      decidedByAccountId: actor.accountId,
      decidedAt: now,
      auditRecordId,
    },
  });
  await settleReviewNotices(transaction, {
    businessEventKey: `freeze-requested:${request.id}`,
    settledAt: now,
  });
};

// A plan holds one Freeze, so the rest of a split one joins its first days. A
// withdrawn rest has no days to join.
const handBackFreeze = async (
  transaction: Transaction,
  plan: VoidedPlan,
  freeze: Row & { state: FreezeState },
  carried: CarriedPause,
): Promise<void> => {
  if (carried.splitFrom === null || freeze.state === FreezeState.WITHDRAWN) {
    if (freeze.state === FreezeState.APPROVED) {
      await withdrawRequest(transaction, plan, carried.from);
    }
    await transaction.freeze.update({
      where: { id: freeze.id },
      data: { subscriptionId: carried.from },
    });
    return;
  }
  await transaction.freeze.update({
    where: { id: freeze.id },
    data: { deletedAt: plan.now },
  });
  await transaction.freeze.update({
    where: { id: carried.splitFrom },
    data: { endsOn: freeze.endsOn },
  });
};

type Carried = { id: string; pause: CarriedPause };

const readCarried = async (
  transaction: Transaction,
  paymentId: string,
): Promise<Carried[]> =>
  (
    await transaction.auditRecord.findMany({
      where: { actionCode: pauseCarriedAction, correlationId: paymentId },
      orderBy: { occurredAt: 'asc' },
      select: { targetId: true, metadata: true },
    })
  ).flatMap(({ targetId, metadata }) =>
    targetId === null || !isCarried(metadata)
      ? []
      : [{ id: targetId, pause: metadata }],
  );

// Voided too, its own sale says where it had taken the pause from. A half
// that is still there keeps its place; one that went back names the first.
const originOf = async (
  transaction: Transaction,
  { id, pause }: Carried,
): Promise<CarriedPause | null> => {
  const { endedByVoid, paymentId } =
    await transaction.subscription.findUniqueOrThrow({
      where: { id: pause.from },
      select: { endedByVoid: true, paymentId: true },
    });
  if (!endedByVoid) return pause;
  if (paymentId === null) return null;
  const before = (await readCarried(transaction, paymentId)).find(
    (carried) => carried.id === (pause.splitFrom ?? id),
  );
  if (before === undefined) return null;
  const origin = await originOf(transaction, before);
  return (
    origin && { ...origin, splitFrom: origin.splitFrom ?? pause.splitFrom }
  );
};

/**
 * Undoes `carryPausesToPlan` when the sale is voided: each pause still on the
 * voided plan returns to the plan it came from, as it is by now. A Freeze a
 * health pause withdrew goes `after` the pauses of the voided plan end: until
 * then its days are of that plan. Taking off one that went back finds it there.
 */
export const handBackCarriedPauses = async (
  transaction: Transaction,
  plan: VoidedPlan,
  when: 'before' | 'after',
): Promise<void> => {
  for (const carried of await readCarried(transaction, plan.paymentId)) {
    const origin = await originOf(transaction, carried);
    // No plan of those still stands: the pause ends with this one.
    if (origin === null) continue;
    const where = {
      id: carried.id,
      subscriptionId: plan.subscriptionId,
      deletedAt: null,
    };
    if (origin.kind === 'pause') {
      if (when === 'after') continue;
      const row = await transaction.healthPause.findFirst({
        where,
        select: rowSelect,
      });
      if (row !== null)
        await handBackHealthPause(transaction, plan, row, origin);
      continue;
    }
    const row = await transaction.freeze.findFirst({
      where: {
        ...where,
        state: when === 'before' ? FreezeState.APPROVED : FreezeState.WITHDRAWN,
      },
      select: { ...rowSelect, state: true },
    });
    if (row !== null) await handBackFreeze(transaction, plan, row, origin);
  }
};
