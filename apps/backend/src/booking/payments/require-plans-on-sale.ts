import type { Prisma } from '../../generated/prisma/client';
import {
  plansOnSale,
  readBookingOpening,
} from '../studio-settings/booking-opening';
import { PaymentRuleError } from './payment-errors';

/**
 * Booking ADR-0022 (owner, 2026-12-26): with no Opening Date nobody buys a
 * Plan, in the app or at the desk. A purchase already open is still finished,
 * a Payment already sent is still reviewed, and Courtesy Access and
 * Evaluations are not sales of a Plan.
 */
export const requirePlansOnSale = async (
  transaction: Prisma.TransactionClient,
  now: Date,
): Promise<void> => {
  if (plansOnSale(await readBookingOpening(transaction, now))) return;
  throw new PaymentRuleError(
    'opening_date_not_set',
    'Plans are not on sale before the studio has an Opening Date',
  );
};
