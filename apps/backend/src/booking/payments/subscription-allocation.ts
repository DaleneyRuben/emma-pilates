import { readBookingOpening } from '../studio-settings/booking-opening';
import type { Prisma } from '../../generated/prisma/client';
import {
  PaymentMethod,
  SubscriptionState,
} from '../../generated/prisma/client';
import type { NotificationRecorder } from '../../notifications/prisma-notification-store';
import { boliviaDate } from '../../time/bolivia-time';
import { civilListDate } from '../../time/list-moment';
import { netAllowanceClasses } from '../commands/net-allowance';
import type { ActiveSubscriptionFacts } from './purchase-eligibility';

type Transaction = Prisma.TransactionClient;

const factsSelect = (now: Date) =>
  ({
    id: true,
    startsOn: true,
    endsOn: true,
    remainingClassAllowance: true,
    payment: { select: { method: true } },
    allowanceAdjustments: {
      where: { deletedAt: null },
      select: { classes: true },
    },
    guestPasses: { where: { deletedAt: null }, select: { id: true } },
    _count: {
      select: {
        bookings: {
          where: { state: 'BOOKED', session: { startsAt: { gt: now } } },
        },
      },
    },
    bookings: {
      where: { state: 'BOOKED', session: { startsAt: { gt: now } } },
      orderBy: { session: { startsAt: 'desc' } },
      take: 1,
      select: { session: { select: { startsAt: true } } },
    },
  }) satisfies Prisma.SubscriptionSelect;

const toFacts = (
  active: Prisma.SubscriptionGetPayload<{
    select: ReturnType<typeof factsSelect>;
  }>,
): ActiveSubscriptionFacts => ({
  id: active.id,
  startsOn: active.startsOn,
  endsOn: active.endsOn,
  remainingClassAllowance: active.remainingClassAllowance,
  extraClasses: netAllowanceClasses(active.allowanceAdjustments),
  futureBookedCount: active._count.bookings,
  courtesy: active.payment?.method === PaymentMethod.COURTESY,
  guestPass: active.guestPasses.length > 0,
  lastBookedOn:
    active.bookings[0] === undefined
      ? null
      : boliviaDate(active.bookings[0].session.startsAt),
});

// Shared by every way a Subscription is allocated (a sale or Courtesy
// Access): the Client's current Subscription, the one already in force, with
// what decides whether it is still effective. A future Subscription is a
// separate row and must not hide this one.
export const loadActiveSubscription = async (
  transaction: Transaction,
  clientId: string,
  now: Date,
): Promise<ActiveSubscriptionFacts | null> => {
  const today = boliviaDate(now);
  const active = await transaction.subscription.findFirst({
    where: {
      clientId,
      state: SubscriptionState.ACTIVE,
      endedByVoid: false,
      startsOn: { lte: today },
    },
    orderBy: [{ endsOn: 'desc' }, { id: 'desc' }],
    select: factsSelect(now),
  });
  return active === null ? null : toFacts(active);
};

/** The same facts of a Subscription this transaction already found. */
export const loadSubscriptionFacts = async (
  transaction: Transaction,
  subscriptionId: string,
  now: Date,
): Promise<ActiveSubscriptionFacts> =>
  toFacts(
    await transaction.subscription.findUniqueOrThrow({
      where: { id: subscriptionId },
      select: factsSelect(now),
    }),
  );

// A voided sale ends its Subscription but leaves the row active, with its
// start ahead when it had not begun, and the database takes one future
// active row per Client. Called before a new Subscription is created.
export const retireVoidedSubscriptions = (
  transaction: Transaction,
  clientId: string,
  now: Date,
) =>
  transaction.subscription.updateMany({
    where: { clientId, state: SubscriptionState.ACTIVE, endedByVoid: true },
    data: { state: SubscriptionState.EXPIRED, expiredAt: now },
  });

export const expireSubscription = (
  transaction: Transaction,
  subscriptionId: string,
  now: Date,
) =>
  transaction.subscription.update({
    where: { id: subscriptionId },
    data: { state: SubscriptionState.EXPIRED, expiredAt: now },
  });

// Owner, 2026-12-23: with nothing in force and a Plan bought for a later day,
// «ya puedes reservar» is false; the line gives the day it starts instead.
const confirmedMessage = async (
  transaction: Transaction,
  input: { clientId: string; subscriptionId: string; now: Date },
): Promise<string> => {
  const today = boliviaDate(input.now);
  const { startsOn } = await transaction.subscription.findUniqueOrThrow({
    where: { id: input.subscriptionId },
    select: { startsOn: true },
  });
  const inForce =
    startsOn <= today ||
    (await transaction.subscription.count({
      where: {
        clientId: input.clientId,
        state: SubscriptionState.ACTIVE,
        endedByVoid: false,
        startsOn: { lte: today },
        endsOn: { gte: today },
      },
    })) > 0;
  // BG-2 (board C19): one short line.
  if (!inForce) return `Tu plan empieza el ${civilListDate(startsOn)}.`;
  return (await readBookingOpening(transaction, input.now)).open
    ? '¡Ya puedes reservar clases!'
    : 'Te avisaremos cuando puedas reservar.';
};

export const notifyPaymentConfirmed = async (
  recordNotification: NotificationRecorder,
  transaction: Transaction,
  input: {
    clientId: string;
    paymentId: string;
    subscriptionId: string;
    now: Date;
  },
): Promise<void> => {
  const client = await transaction.client.findUniqueOrThrow({
    where: { id: input.clientId },
    select: { account: { select: { id: true } } },
  });
  if (client.account === null) return;
  await recordNotification(transaction, {
    accountId: client.account.id,
    category: 'subscription_payment',
    type: 'payment_confirmed',
    businessEventKey: `payment-confirmed:${input.paymentId}`,
    title: 'Pago confirmado',
    message: await confirmedMessage(transaction, input),
    destination: { type: 'subscription', id: input.subscriptionId },
    occurredAt: input.now,
  });
};
