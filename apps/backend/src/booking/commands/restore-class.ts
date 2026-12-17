import type { Prisma } from '../../generated/prisma/client';
import { AllowanceAdjustmentReason } from '../../generated/prisma/client';
import { runInStoreReviewScope } from '../../database/store-review-scope';

type Transaction = Prisma.TransactionClient;

type RestoreInput = {
  bookingId: string;
  subscriptionId: string;
  clientId: string;
  now: Date;
};

// An extra-funded Booking names its consumption row. Returning that class
// to the base allowance can break remaining <= original. Reverse the
// consumption instead, and leave the base pool alone.
//
// AFT-039 (ADR-0114): the class goes back to whoever owns the Booking, on
// either side of the store-review wall. A Booking passes the wall by its
// Session's Branch, but the Plan and its adjustments by their Client's
// Account, so a reviewer's Booking made in a real class before the wall
// (REL-016) would otherwise find no Plan and fail the whole cancellation.
// The rows are keyed by the Booking's own ids, never by a request value.
export const restoreBookedClass = (
  transaction: Transaction,
  input: RestoreInput,
): Promise<void> =>
  runInStoreReviewScope('all', () => restoreAcrossWall(transaction, input));

const restoreAcrossWall = async (
  transaction: Transaction,
  input: RestoreInput,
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

// A same-week reschedule keeps the class already spent: the consumption
// moves to the replacement Booking, so cancelling it later returns that class.
// Across the wall for the same reason as restoreBookedClass.
export const moveConsumptionToBooking = (
  transaction: Transaction,
  input: { fromBookingId: string; toBookingId: string },
): Promise<void> =>
  runInStoreReviewScope('all', () => moveAcrossWall(transaction, input));

const moveAcrossWall = async (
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
