import type { Prisma } from '../../generated/prisma/client';
import { readBookingOpening } from '../studio-settings/booking-opening';
import { readBookingWindowDays } from '../studio-settings/prisma-studio-settings';

// Booking ADR-0022: nobody books, joins a Waitlist or reschedules before the
// studio opens booking, the team included.
export const readOpenBookingWindowDays = async (
  transaction: Prisma.TransactionClient,
  now: Date,
): Promise<number> => {
  if (!(await readBookingOpening(transaction, now)).open) {
    throw new Error('Booking is not open yet');
  }
  return readBookingWindowDays(transaction);
};
