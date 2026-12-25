import type { Prisma } from '../../generated/prisma/client';
import {
  FreezeState,
  PaymentMethod,
  PaymentState,
  SubscriptionState,
} from '../../generated/prisma/client';
import type { AuditActor } from '../../system-identity/authentication/audit-actor';
import {
  keepPaidDays,
  type PaidDays,
  type PaidPlan,
} from '../health-pause/keep-paid-days';
import {
  daysOf,
  type CivilRange,
  type ClosedDays,
} from '../studio-closures/closed-days';
import { movePlans } from '../studio-closures/move-plans';
import { readClosedDays } from '../studio-closures/read-closed-days';
import { loadLivePauses, pausesReached, takePauses } from './carry-pauses';

type Transaction = Prisma.TransactionClient;

/** Every day off of hers: the closed ones and those of each live pause. */
export const readDaysOffOf = async (
  transaction: Pick<Transaction, 'healthPause' | 'freeze'>,
  clientId: string,
  closed: ClosedDays,
): Promise<ClosedDays> => {
  const where = { clientId, deletedAt: null };
  const select = { startsOn: true, endsOn: true } as const;
  const pauses: CivilRange[] = [
    ...(await transaction.healthPause.findMany({ where, select })),
    ...(await transaction.freeze.findMany({
      where: { ...where, state: FreezeState.APPROVED },
      select,
    })),
  ];
  return new Set([...closed, ...pauses.flatMap(daysOf)]);
};

/** Her paid plans, running or to start, before something moves them. */
export const readPaidDays = async (
  transaction: Transaction,
  clientId: string,
  closed?: ClosedDays,
): Promise<PaidDays> => ({
  plans: await transaction.subscription.findMany({
    where: {
      clientId,
      state: SubscriptionState.ACTIVE,
      endedByVoid: false,
      payment: { method: { not: PaymentMethod.COURTESY } },
    },
    select: { id: true, startsOn: true, endsOn: true },
  }),
  daysOff: await readDaysOffOf(
    transaction,
    clientId,
    closed ?? (await readClosedDays(transaction)),
  ),
});

// A voided sale gave the plan its days back, so its cut says nothing now.
const readStandingCuts = async (
  transaction: Transaction,
  ids: string[],
  voiding: string | undefined,
): Promise<ReadonlySet<string>> => {
  const cuts = await transaction.auditRecord.findMany({
    where: { actionCode: 'subscription.ended_early', targetId: { in: ids } },
    select: { targetId: true, correlationId: true },
  });
  const undone = await transaction.payment.findMany({
    where: {
      id: { in: cuts.map(({ correlationId }) => correlationId) },
      state: PaymentState.VOIDED,
    },
    select: { id: true },
  });
  const gone = new Set(undone.map(({ id }) => id));
  return new Set(
    cuts.flatMap(({ targetId, correlationId }) =>
      targetId === null ||
      (gone.has(correlationId) && correlationId !== voiding)
        ? []
        : [targetId],
    ),
  );
};

/** The dates that leave each plan the days it had (`keepPaidDays`). */
export const datesKeepingPaidDays = async (
  transaction: Transaction,
  before: PaidDays,
  after: PaidDays,
  /** The sale being voided: the plans it cut have their days from it. */
  voiding?: string,
): Promise<PaidPlan[]> => {
  const ids = after.plans.map(({ id }) => id);
  const [cut, sold] = await Promise.all([
    readStandingCuts(transaction, ids, voiding),
    transaction.subscription.findMany({
      where: { id: { in: ids } },
      select: { id: true, payment: { select: { startsOn: true } } },
    }),
  ]);
  return keepPaidDays(before, after, {
    cut,
    soldFor: new Map(
      sold.flatMap(({ id, payment }) =>
        payment === null ? [] : [[id, payment.startsOn]],
      ),
    ),
  });
};

/**
 * A pause whose plan ends before it does is the next one's from there, as it
 * is when a renewal takes it: that plan has its days by now.
 */
export const passPausesOn = async (
  transaction: Transaction,
  input: { clientId: string; actor: AuditActor; now: Date },
  plans: readonly PaidPlan[],
): Promise<void> => {
  if (plans.length === 0) return;
  const closed = await readClosedDays(transaction);
  for (const plan of plans) {
    const { paymentId } = await transaction.subscription.findUniqueOrThrow({
      where: { id: plan.id },
      select: { paymentId: true },
    });
    if (paymentId === null) continue;
    const pauses = await loadLivePauses(transaction, {
      clientId: input.clientId,
      since: plan.startsOn,
      except: plan.id,
    });
    const owners = await transaction.subscription.findMany({
      where: {
        id: { in: pauses.map(({ subscriptionId }) => subscriptionId) },
        startsOn: { lt: plan.startsOn },
        endsOn: { lt: plan.startsOn },
      },
      select: { id: true },
    });
    const own = new Set(owners.map(({ id }) => id));
    await takePauses(
      transaction,
      { ...input, paymentId, subscriptionId: plan.id },
      pausesReached(
        plan,
        pauses.filter(
          ({ subscriptionId, startsOn }) =>
            own.has(subscriptionId) && startsOn <= plan.endsOn,
        ),
        closed,
      ).map((move) => ({
        ...move,
        planEndsOnBefore: plan.endsOn,
        planEndsOn: plan.endsOn,
      })),
    );
  }
};

/**
 * After a void or a closure moved her plans: each keeps the days it had.
 * Answers whether any changed.
 */
export const givePaidDaysBack = async (
  transaction: Transaction,
  input: { clientId: string; actor: AuditActor; now: Date; voiding?: string },
  before: PaidDays,
): Promise<boolean> => {
  const kept = await datesKeepingPaidDays(
    transaction,
    before,
    await readPaidDays(transaction, input.clientId),
    input.voiding,
  );
  await movePlans(transaction, kept, input.now);
  await passPausesOn(transaction, input, kept);
  return kept.length > 0;
};
