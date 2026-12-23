import type { Prisma } from '../../generated/prisma/client';
import {
  AllowanceAdjustmentReason,
  BookingCancellationCause,
  BookingState,
} from '../../generated/prisma/client';
import {
  consumeOneClass,
  linkConsumptionToBooking,
  readExtraClasses,
} from '../commands/consume-allowance';
import { restoreBookedClass } from '../commands/restore-class';
import { HealthPauseError } from './health-pause-errors';
import type { HealthPauseReturn } from './plan-health-pause';
import type { StoredHealthPause } from './stored-health-pause';

type Transaction = Prisma.TransactionClient;

type Input = {
  pauseId: string;
  clientId: string;
  accountId: string;
  now: Date;
};

const cancel = async (
  transaction: Transaction,
  bookingId: string,
  input: Input,
): Promise<void> => {
  const { createdAt } = await transaction.booking.findUniqueOrThrow({
    where: { id: bookingId },
    select: { createdAt: true },
  });
  const cancelled = await transaction.booking.updateMany({
    where: { id: bookingId, state: BookingState.BOOKED },
    data: {
      state: BookingState.CANCELLED,
      // The row check wants it at or after the instant that booked it.
      cancelledAt: createdAt > input.now ? createdAt : input.now,
      cancelledByAccountId: input.accountId,
      cancellationCause: BookingCancellationCause.CLIENT_REQUEST,
    },
  });
  if (cancelled.count !== 1) throw new Error('Booking is not cancellable');
};

/** Returns each class once: its row and the class travel together. */
export const returnClasses = async (
  transaction: Transaction,
  returns: readonly HealthPauseReturn[],
  current: StoredHealthPause | null,
  input: Input,
): Promise<void> => {
  const already = new Set(
    (current?.returnedClasses ?? []).map((item) => item.bookingId),
  );
  for (const item of returns) {
    if (already.has(item.bookingId)) continue;
    if (item.cause === 'cancelled') {
      await cancel(transaction, item.bookingId, input);
    }
    await restoreBookedClass(transaction, {
      bookingId: item.bookingId,
      subscriptionId: item.subscriptionId,
      clientId: input.clientId,
      now: input.now,
    });
    await transaction.healthPauseReturnedClass.create({
      data: {
        healthPauseId: input.pauseId,
        bookingId: item.bookingId,
        cause: item.cause,
        returnedAt: input.now,
      },
    });
  }
};

// The class goes back where it came from. A consumption keeps its Booking
// for good (the column is unique, removed rows included), so an extra class
// revives its own row instead of writing a second one.
const spendAgain = async (
  transaction: Transaction,
  booking: { bookingId: string; subscriptionId: string },
  input: Input,
): Promise<void> => {
  const consumption = await transaction.allowanceAdjustment.findFirst({
    where: {
      bookingId: booking.bookingId,
      reason: AllowanceAdjustmentReason.CONSUMPTION,
      deletedAt: { not: null },
    },
    select: { id: true },
  });
  if (
    consumption !== null &&
    (await readExtraClasses(transaction, booking.subscriptionId)) > 0
  ) {
    await transaction.allowanceAdjustment.update({
      where: { id: consumption.id },
      data: { deletedAt: null },
    });
    return;
  }
  const source = await consumeOneClass(transaction, {
    subscriptionId: booking.subscriptionId,
    clientId: input.clientId,
    authorAccountId: input.accountId,
    now: input.now,
  });
  if (source === null) {
    throw new HealthPauseError('health_pause_class_already_used');
  }
  if (source === 'extra') {
    await linkConsumptionToBooking(transaction, booking);
  }
};

/** Missed and late ones outside the new dates count as used again. */
export const countClassesAgain = async (
  transaction: Transaction,
  returns: readonly HealthPauseReturn[],
  current: StoredHealthPause | null,
  input: Input,
): Promise<void> => {
  const kept = new Set(returns.map((item) => item.bookingId));
  for (const item of current?.returnedClasses ?? []) {
    if (item.cause === 'cancelled' || kept.has(item.bookingId)) continue;
    await spendAgain(
      transaction,
      {
        bookingId: item.bookingId,
        subscriptionId: item.booking.subscriptionId,
      },
      input,
    );
    await transaction.healthPauseReturnedClass.update({
      where: { id: item.id },
      data: { countedAgainAt: input.now },
    });
  }
};
