import type { Prisma } from '../../generated/prisma/client';
import { FreezeState } from '../../generated/prisma/client';
import type { AuditActor } from '../../system-identity/authentication/audit-actor';
import { addCivilDays } from '../../time/bolivia-time';
import {
  pauseCarriedAction,
  pausedDaysIn,
  type PausedDays,
} from '../health-pause/absorbed-days';
import {
  openDaysIn,
  type CivilRange,
  type ClosedDays,
} from '../studio-closures/closed-days';
import { readClosedDays } from '../studio-closures/read-closed-days';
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

// A plan holds one Freeze, so the rest of a split one joins its first days.
const handBackFreeze = async (
  transaction: Transaction,
  plan: VoidedPlan,
  freeze: Row,
  carried: CarriedPause,
): Promise<void> => {
  if (carried.splitFrom === null) {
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

// The cut days hold her pauses as they were at the cut. One that stayed on
// the cut plan has given it since whatever it grew; one the sale took has
// given it nothing. A day of theirs the studio closed since is not theirs any
// more: the plan gets it back as a closed day.
const daysChanged = async (
  transaction: Transaction,
  plan: VoidedPlan,
  cut: { planId: string; pausedDays: Readonly<Record<string, number>> },
  carried: readonly Carried[],
  closed: ClosedDays,
): Promise<number> => {
  const daysNow = async (id: string, subscriptionId: string) => {
    const row = await transaction.healthPause.findFirst({
      where: { id, subscriptionId, deletedAt: null },
      select: rowSelect,
    });
    return row === null ? 0 : openDaysIn(row, closed);
  };
  let changed = 0;
  for (const [id, then] of Object.entries(cut.pausedDays)) {
    const taken = carried.find(
      (item) => item.id === id || item.pause.splitFrom === id,
    );
    if (taken === undefined) {
      changed += Math.min(0, (await daysNow(id, cut.planId)) - then);
      continue;
    }
    const kept =
      taken.pause.splitFrom === null ? 0 : await daysNow(id, cut.planId);
    changed += kept + (await daysNow(taken.id, plan.subscriptionId)) - then;
  }
  for (const { id, pause } of carried) {
    if (pause.kind !== 'freeze' || pause.from !== cut.planId) continue;
    const row = await transaction.freeze.findFirst({
      where: {
        id,
        subscriptionId: plan.subscriptionId,
        state: FreezeState.APPROVED,
        deletedAt: null,
      },
      select: rowSelect,
    });
    changed += (row === null ? 0 : openDaysIn(row, closed)) - pause.days;
  }
  return changed;
};

/**
 * Undoes `carryPausesToPlan` when the sale is voided: each pause still on the
 * voided plan returns to the plan it came from. The answer is how many days
 * her pauses gained or lost since the sale cut each plan, which the days the
 * void gives back do not know.
 */
export const handBackCarriedPauses = async (
  transaction: Transaction,
  plan: VoidedPlan,
): Promise<Map<string, number>> => {
  const carried = await readCarried(transaction, plan.paymentId);
  const cuts = await transaction.auditRecord.findMany({
    where: {
      actionCode: 'subscription.ended_early',
      targetType: 'subscription',
      correlationId: plan.paymentId,
    },
    select: { targetId: true, metadata: true },
  });
  const closed = await readClosedDays(transaction);
  const changed = new Map<string, number>();
  // A closure may have cut the same plan again under this sale.
  const pausedDaysByPlan = new Map<string, PausedDays>();
  for (const { targetId, metadata } of cuts) {
    if (targetId === null) continue;
    pausedDaysByPlan.set(targetId, {
      ...pausedDaysByPlan.get(targetId),
      ...pausedDaysIn(metadata),
    });
  }
  for (const [planId, pausedDays] of pausedDaysByPlan) {
    changed.set(
      planId,
      await daysChanged(
        transaction,
        plan,
        { planId, pausedDays },
        carried,
        closed,
      ),
    );
  }
  for (const { id, pause } of carried) {
    const standing = await transaction.subscription.count({
      where: { id: pause.from, endedByVoid: false },
    });
    // That plan was voided too: the pause ends with this one.
    if (standing === 0) continue;
    const where = {
      id,
      subscriptionId: plan.subscriptionId,
      deletedAt: null,
    };
    if (pause.kind === 'pause') {
      const row = await transaction.healthPause.findFirst({
        where,
        select: rowSelect,
      });
      if (row !== null)
        await handBackHealthPause(transaction, plan, row, pause);
      continue;
    }
    const row = await transaction.freeze.findFirst({
      where: { ...where, state: FreezeState.APPROVED },
      select: rowSelect,
    });
    if (row !== null) await handBackFreeze(transaction, plan, row, pause);
  }
  return changed;
};
