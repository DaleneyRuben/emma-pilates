import type { Prisma } from '../../generated/prisma/client';
import { AllowanceAdjustmentReason } from '../../generated/prisma/client';

type Transaction = Prisma.TransactionClient;

// An extra-funded Booking names its consumption row. Returning that class
// to the base allowance can break remaining <= original. Reverse the
// consumption instead, and leave the base pool alone.
export const restoreBookedClass = async (
  transaction: Transaction,
  input: {
    bookingId: string;
    subscriptionId: string;
    clientId: string;
    now: Date;
  },
): Promise<void> => {
  const reversed = await transaction.allowanceAdjustment.updateMany({
    where: {
      bookingId: input.bookingId,
      subscriptionId: input.subscriptionId,
      clientId: input.clientId,
      reason: AllowanceAdjustmentReason.CONSUMPTION,
      deletedAt: null,
    },
    data: { deletedAt: input.now },
  });
  if (reversed.count === 0) {
    const restored = await transaction.subscription.updateMany({
      where: { id: input.subscriptionId, clientId: input.clientId },
      data: { remainingClassAllowance: { increment: 1 } },
    });
    if (restored.count !== 1) {
      throw new Error('Booking Subscription is unavailable');
    }
  }
  await transaction.guestPass.updateMany({
    where: { bookingId: input.bookingId, deletedAt: null },
    data: { bookingId: null },
  });
};

/** The same for every Booking of one Session, in a few statements. */
export const restoreBookedClasses = async (
  transaction: Transaction,
  bookings: readonly { id: string; subscriptionId: string }[],
  now: Date,
): Promise<void> => {
  const bookingId = { in: bookings.map(({ id }) => id) };
  const consumption = {
    bookingId,
    reason: AllowanceAdjustmentReason.CONSUMPTION,
    deletedAt: null,
  };
  const extra = await transaction.allowanceAdjustment.findMany({
    where: consumption,
    select: { bookingId: true },
  });
  if (extra.length > 0) {
    await transaction.allowanceAdjustment.updateMany({
      where: consumption,
      data: { deletedAt: now },
    });
  }
  const funded = new Set(extra.map((row) => row.bookingId));
  const classes = new Map<string, number>();
  for (const { id, subscriptionId } of bookings) {
    if (funded.has(id)) continue;
    classes.set(subscriptionId, (classes.get(subscriptionId) ?? 0) + 1);
  }
  for (const count of new Set(classes.values())) {
    const ids = [...classes.keys()].filter((id) => classes.get(id) === count);
    const restored = await transaction.subscription.updateMany({
      where: { id: { in: ids } },
      data: { remainingClassAllowance: { increment: count } },
    });
    if (restored.count !== ids.length) {
      throw new Error('Booking Subscription is unavailable');
    }
  }
  await transaction.guestPass.updateMany({
    where: { bookingId, deletedAt: null },
    data: { bookingId: null },
  });
};

// A same-week reschedule keeps the class already spent: the consumption
// moves to the replacement Booking, so cancelling it later returns that class.
export const moveConsumptionToBooking = async (
  transaction: Transaction,
  input: { fromBookingId: string; toBookingId: string },
): Promise<void> => {
  await transaction.allowanceAdjustment.updateMany({
    where: {
      bookingId: input.fromBookingId,
      reason: AllowanceAdjustmentReason.CONSUMPTION,
      deletedAt: null,
    },
    data: { bookingId: input.toBookingId },
  });
  await transaction.guestPass.updateMany({
    where: { bookingId: input.fromBookingId, deletedAt: null },
    data: { bookingId: input.toBookingId },
  });
};
