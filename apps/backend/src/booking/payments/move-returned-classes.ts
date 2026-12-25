import type { Prisma } from '../../generated/prisma/client';
import {
  AllowanceAdjustmentReason,
  BookingState,
} from '../../generated/prisma/client';
import { boliviaInstant } from '../../time/bolivia-time';
import { netAllowanceClasses } from '../commands/net-allowance';
import type { ClassesThatMove } from './early-renewal';
import {
  auditClassMove,
  type ClassMove,
  type Grant,
  movePart,
  type MovedClasses,
  moveRewardedPasses,
} from './moved-classes';

type Transaction = Prisma.TransactionClient;

type PlanChange = { from: string; to: string };

/**
 * A spent Plan got classes back while its renewal waited for the review
 * (owner, 2026-12-23, booking ADR-0023). It ends the day before the renewal
 * starts, so what it still holds passes to the new Plan as extra classes, on
 * top of the ones she bought. A class already booked from the new start on
 * passes with the class that pays for it. Only those pass from a Guest Pass:
 * its class is lost with it when she did not book it (ADR-0005).
 */
export const moveReturnedClasses = async (
  transaction: Transaction,
  move: ClassMove,
  plans: PlanChange & { startsOn: Date; classes?: ClassesThatMove },
): Promise<void> => {
  const { from, to } = plans;
  const old = await transaction.subscription.findUniqueOrThrow({
    where: { id: from },
    select: {
      remainingClassAllowance: true,
      allowanceAdjustments: {
        where: { deletedAt: null },
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        select: { id: true, classes: true, reason: true },
      },
      bookings: {
        where: {
          state: BookingState.BOOKED,
          session: {
            startsAt: { gt: move.now, gte: boliviaInstant(plans.startsOn, 0) },
          },
        },
        orderBy: { id: 'asc' },
        select: {
          id: true,
          allowanceAdjustment: { select: { id: true, deletedAt: true } },
        },
      },
    },
  });

  const bookingIds = old.bookings.map(({ id }) => id);
  const spentExtras = old.bookings.flatMap(({ allowanceAdjustment }) =>
    allowanceAdjustment === null || allowanceAdjustment.deletedAt !== null
      ? []
      : [allowanceAdjustment.id],
  );
  const unused =
    plans.classes === 'booked'
      ? { extras: 0, base: 0 }
      : {
          extras: Math.max(0, netAllowanceClasses(old.allowanceAdjustments)),
          base: old.remainingClassAllowance,
        };
  const extras = unused.extras + spentExtras.length;
  const paidByBase = old.bookings
    .filter(
      ({ allowanceAdjustment }) =>
        allowanceAdjustment === null || allowanceAdjustment.deletedAt !== null,
    )
    .map(({ id }) => id);
  const base = unused.base + paidByBase.length;
  if (base + extras === 0) return;

  await transaction.booking.updateMany({
    where: { id: { in: bookingIds } },
    data: { subscriptionId: to },
  });
  await transaction.allowanceAdjustment.updateMany({
    where: { id: { in: spentExtras } },
    data: { subscriptionId: to },
  });
  const moved: MovedClasses = {
    toSubscriptionId: to,
    ...(await moveGrants(transaction, move, plans, {
      grants: old.allowanceAdjustments.filter(({ classes }) => classes > 0),
      classes: extras,
    })),
    baseGrantId: await moveBase(transaction, move, plans, {
      classes: base,
      paidByBase,
    }),
    bookingIds,
    paidByBase,
  };
  await auditClassMove(transaction, move, {
    actionCode: 'subscription.classes_moved',
    subscriptionId: from,
    metadata: { ...moved, classes: base + extras },
  });
};

// The newest first: which one she used is not written anywhere.
const moveGrants = async (
  transaction: Transaction,
  move: ClassMove,
  plans: PlanChange,
  input: { grants: readonly Grant[]; classes: number },
): Promise<Pick<MovedClasses, 'grantIds' | 'splitGrantIds'>> => {
  let left = input.classes;
  const whole: Grant[] = [];
  const begun: Grant[] = [];
  for (const grant of input.grants) {
    if (grant.classes > left) {
      begun.push(grant);
      continue;
    }
    whole.push(grant);
    left -= grant.classes;
  }
  const grantIds = whole.map(({ id }) => id);
  await transaction.allowanceAdjustment.updateMany({
    where: { id: { in: grantIds } },
    data: { subscriptionId: plans.to },
  });
  await moveRewardedPasses(transaction, { ...plans, grants: whole });

  const splitGrantIds: string[] = [];
  for (const grant of begun) {
    const classes = Math.min(left, grant.classes);
    if (classes === 0) break;
    splitGrantIds.push(
      await movePart(transaction, move, { ...plans, grant, classes }),
    );
    left -= classes;
  }
  return { grantIds, splitGrantIds };
};

// The new Plan's own allowance is what she bought, and the database keeps the
// rest at or under it: a class of the old Plan arrives as an extra one, and
// the Booking it paid for names it, so cancelling gives that one back.
const moveBase = async (
  transaction: Transaction,
  move: ClassMove,
  plans: PlanChange,
  input: { classes: number; paidByBase: readonly string[] },
): Promise<string | null> => {
  if (input.classes === 0) return null;
  const row = {
    subscriptionId: plans.to,
    clientId: move.clientId,
    authorAccountId: move.actor.accountId,
    createdAt: move.now,
  };
  await transaction.subscription.update({
    where: { id: plans.from },
    // Less what was read: a class that comes back meanwhile stays, and the
    // worker passes it later.
    data: {
      remainingClassAllowance: {
        decrement: input.classes - input.paidByBase.length,
      },
    },
  });
  const { id } = await transaction.allowanceAdjustment.create({
    data: {
      ...row,
      classes: input.classes,
      reason: AllowanceAdjustmentReason.CLASS_RETURN,
    },
    select: { id: true },
  });
  // A Booking names one row for good; a removed one lets it go.
  await transaction.allowanceAdjustment.updateMany({
    where: {
      bookingId: { in: [...input.paidByBase] },
      deletedAt: { not: null },
    },
    data: { bookingId: null },
  });
  for (const bookingId of input.paidByBase) {
    await transaction.allowanceAdjustment.create({
      data: {
        ...row,
        bookingId,
        classes: -1,
        reason: AllowanceAdjustmentReason.CONSUMPTION,
      },
    });
  }
  return id;
};
