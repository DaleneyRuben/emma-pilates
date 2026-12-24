import type { Prisma } from '../../generated/prisma/client';
import {
  PaymentMethod,
  SubscriptionState,
} from '../../generated/prisma/client';
import { boliviaDate } from '../../time/bolivia-time';

type Reader = Pick<Prisma.TransactionClient, 'subscription'>;

// A Courtesy Access and her own Guest Pass are both courtesy Payments, so
// neither counts. A Subscription with no Payment is a Plan sold before the
// app recorded payments.
export const everPaidPlanWhere = {
  endedByVoid: false,
  OR: [
    { paymentId: null },
    {
      payment: { method: { not: PaymentMethod.COURTESY }, voidedAt: null },
    },
  ],
} satisfies Prisma.SubscriptionWhereInput;

export const paidPlanWhere = {
  ...everPaidPlanWhere,
  state: SubscriptionState.ACTIVE,
} satisfies Prisma.SubscriptionWhereInput;

const hasPlan = async (
  reader: Reader,
  clientId: string,
  now: Date,
  inForce: boolean,
): Promise<boolean> => {
  const today = boliviaDate(now);
  const paid = await reader.subscription.findFirst({
    where: {
      ...paidPlanWhere,
      clientId,
      ...(inForce ? { startsOn: { lte: today } } : {}),
      endsOn: { gte: today },
    },
    select: { id: true },
  });
  return paid !== null;
};

/**
 * Whether a Client's code gives a friend a free class: she has a paid Plan,
 * in force (walkthrough n.º 22) or yet to start (owner, 2026-12-23).
 */
export const hasPaidPlan = (reader: Reader, clientId: string, now: Date) =>
  hasPlan(reader, clientId, now, false);

/** Whether that class opens at once: before her Plan's first day it waits. */
export const hasPaidPlanInForce = (
  reader: Reader,
  clientId: string,
  now: Date,
) => hasPlan(reader, clientId, now, true);
