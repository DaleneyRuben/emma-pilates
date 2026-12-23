import type { Prisma } from '../../generated/prisma/client';
import {
  AllowanceAdjustmentReason,
  BookingState,
  SubscriptionState,
} from '../../generated/prisma/client';
import { boliviaDate } from '../../time/bolivia-time';
import { netAllowanceClasses } from '../commands/net-allowance';
import {
  auditClassMove,
  type ClassMove,
  type Grant,
  movePart,
  type MovedClasses,
  moveRewardedPasses,
} from './moved-classes';

type Transaction = Prisma.TransactionClient;

type Undo = { move: ClassMove; from: string; to: string };

const isIds = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every((id) => typeof id === 'string');

const isMoved = (value: unknown): value is MovedClasses => {
  if (typeof value !== 'object' || value === null) return false;
  const moved = value as MovedClasses;
  return (
    typeof moved.toSubscriptionId === 'string' &&
    (moved.baseGrantId === null || typeof moved.baseGrantId === 'string') &&
    isIds(moved.grantIds) &&
    isIds(moved.splitGrantIds) &&
    isIds(moved.bookingIds) &&
    isIds(moved.paidByBase)
  );
};

/**
 * Voiding the renewal gives the old Plan back what the renewal took from it
 * (booking ADR-0023), once its days are back: the classes she did not use, and
 * what she had booked with them before this sale was confirmed.
 */
export const returnMovedClasses = async (
  transaction: Transaction,
  move: ClassMove,
): Promise<void> => {
  // The one at the confirmation, then any the worker made: the first alone
  // names Bookings.
  const records = await transaction.auditRecord.findMany({
    where: {
      actionCode: 'subscription.classes_moved',
      targetType: 'subscription',
      correlationId: move.paymentId,
    },
    orderBy: [{ occurredAt: 'asc' }, { id: 'asc' }],
    select: { targetId: true, metadata: true },
  });
  for (const { targetId, metadata } of records) {
    if (targetId === null || !isMoved(metadata)) continue;
    await returnMove(transaction, move, { planId: targetId, moved: metadata });
  }
};

const returnMove = async (
  transaction: Transaction,
  move: ClassMove,
  { planId, moved }: { planId: string; moved: MovedClasses },
): Promise<void> => {
  const old = await transaction.subscription.findFirst({
    // One voided too keeps nothing.
    where: { id: planId, endedByVoid: false },
    select: { id: true, state: true, startsOn: true, endsOn: true },
  });
  if (old === null) return;

  const undo: Undo = { move, from: moved.toSubscriptionId, to: old.id };
  const bookings =
    old.state === SubscriptionState.ACTIVE
      ? await returnBookings(transaction, undo, moved, old)
      : { ids: [], paidByBase: 0 };
  const classes = await returnUnused(
    transaction,
    undo,
    moved,
    bookings.paidByBase,
  );
  if (classes === 0) return;
  await auditClassMove(transaction, move, {
    actionCode: 'subscription.classes_returned',
    subscriptionId: old.id,
    metadata: {
      fromSubscriptionId: undo.from,
      classes,
      bookingIds: bookings.ids,
    },
  });
};

// The Booking she holds today, when she moved it to another Session since.
const currentBooking = async (transaction: Transaction, bookingId: string) => {
  let id = bookingId;
  for (;;) {
    const booking = await transaction.booking.findUniqueOrThrow({
      where: { id },
      select: {
        id: true,
        state: true,
        rescheduledToBookingId: true,
        session: { select: { startsAt: true } },
      },
    });
    if (booking.rescheduledToBookingId === null) return booking;
    id = booking.rescheduledToBookingId;
  }
};

// A Booking on a day the old Plan covers again goes back to it. Any other
// stays with the voided sale, whose future Bookings are cancelled.
const returnBookings = async (
  transaction: Transaction,
  { move, to }: Undo,
  moved: MovedClasses,
  old: { startsOn: Date; endsOn: Date },
): Promise<{ ids: string[]; paidByBase: number }> => {
  const ids: string[] = [];
  let paidByBase = 0;
  for (const bookingId of moved.bookingIds) {
    const booking = await currentBooking(transaction, bookingId);
    const { startsAt } = booking.session;
    const day = boliviaDate(startsAt);
    if (
      booking.state !== BookingState.BOOKED ||
      startsAt <= move.now ||
      day < old.startsOn ||
      day > old.endsOn
    ) {
      continue;
    }
    ids.push(booking.id);
    await transaction.booking.update({
      where: { id: booking.id },
      data: { subscriptionId: to },
    });
    const byBase = moved.paidByBase.includes(bookingId);
    if (byBase) paidByBase += 1;
    await transaction.allowanceAdjustment.updateMany({
      where: { bookingId: booking.id, deletedAt: null },
      data: byBase
        ? { deletedAt: move.now, bookingId: null }
        : { subscriptionId: to },
    });
  }
  return { ids, paidByBase };
};

/** Answers how many classes went back, those of the Bookings among them. */
const returnUnused = async (
  transaction: Transaction,
  undo: Undo,
  moved: MovedClasses,
  paidByBase: number,
): Promise<number> => {
  const { move, from, to } = undo;
  const live = await transaction.allowanceAdjustment.findMany({
    where: { subscriptionId: from, deletedAt: null },
    orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    select: {
      id: true,
      classes: true,
      reason: true,
      booking: {
        select: { state: true, session: { select: { startsAt: true } } },
      },
    },
  });
  // This void cancels what is still ahead, so those classes were not used.
  const freed = live.filter(
    ({ reason, booking }) =>
      reason === AllowanceAdjustmentReason.CONSUMPTION &&
      booking?.state === BookingState.BOOKED &&
      booking.session.startsAt > move.now,
  );
  const net = netAllowanceClasses(live);
  let left = net + freed.length - paidByBase;
  let returned = 0;

  const extras = new Set([...moved.grantIds, ...moved.splitGrantIds]);
  const whole: Grant[] = [];
  for (const grant of live.filter(({ id }) => extras.has(id))) {
    const classes = Math.min(grant.classes, Math.max(0, left));
    if (classes === 0) break;
    left -= classes;
    returned += classes;
    if (classes === grant.classes) whole.push(grant);
    else await movePart(transaction, move, { from, to, grant, classes });
  }
  await transaction.allowanceAdjustment.updateMany({
    where: { id: { in: whole.map(({ id }) => id) } },
    data: { subscriptionId: to },
  });
  await moveRewardedPasses(transaction, { from, to, grants: whole });

  const base = live.find(({ id }) => id === moved.baseGrantId);
  if (base !== undefined) {
    const classes = Math.min(base.classes, Math.max(0, left) + paidByBase);
    returned += classes;
    await returnBase(transaction, undo, base, { classes, paidByBase });
  }

  await transaction.allowanceAdjustment.updateMany({
    where: {
      id: {
        in: freed.slice(0, Math.max(0, returned - net)).map(({ id }) => id),
      },
    },
    data: { deletedAt: move.now },
  });
  return returned;
};

// Back to the old Plan's own allowance, where it came from. The ones that pay
// for a returned Booking are spent there already.
const returnBase = async (
  transaction: Transaction,
  { move, from, to }: Undo,
  grant: Grant,
  input: { classes: number; paidByBase: number },
): Promise<void> => {
  if (input.classes === 0) return;
  await transaction.subscription.update({
    where: { id: to },
    data: {
      remainingClassAllowance: { increment: input.classes - input.paidByBase },
    },
  });
  if (input.classes === grant.classes) {
    await transaction.allowanceAdjustment.update({
      where: { id: grant.id },
      data: { deletedAt: move.now },
    });
    return;
  }
  await transaction.allowanceAdjustment.create({
    data: {
      subscriptionId: from,
      clientId: move.clientId,
      classes: -input.classes,
      reason: grant.reason,
      authorAccountId: move.actor.accountId,
      createdAt: move.now,
    },
  });
};
