import type { Prisma } from '../../generated/prisma/client';
import {
  AuditActorKind,
  AuditOutcome,
  FounderMembershipStatus,
  PaymentMethod,
} from '../../generated/prisma/client';
import {
  recordNotification as defaultNotificationRecorder,
  type NotificationRecorder,
} from '../../notifications/prisma-notification-store';
import { boliviaDate } from '../../time/bolivia-time';
import {
  decideFounderGap,
  founderRenewalDeadline,
  type FounderRules,
} from './founder-membership';
import { discountLostKey, discountLostNotice } from './founder-notices';
import {
  countsInFounderGap,
  founderGapPaymentSelect,
} from './founder-plan-history';
import {
  type HeldFounder,
  priceFounderSale,
  readFounderRules,
  readHeldFounder,
} from './prisma-founder-membership';
import type { SaleRules } from './sale-rules';

type Transaction = Prisma.TransactionClient;

const civil = (date: Date): Date =>
  new Date(`${date.toISOString().slice(0, 10)}T00:00:00.000Z`);

// Voided and courtesy Subscriptions are not a real end.
const readLatestRealEnd = async (
  transaction: Transaction,
  input: { clientId: string; since: Date },
): Promise<Date | null> => {
  const paid = await transaction.subscription.findMany({
    where: {
      clientId: input.clientId,
      payment: {
        state: { not: 'VOIDED' },
        method: { not: PaymentMethod.COURTESY },
      },
    },
    select: { endsOn: true, payment: { select: founderGapPaymentSelect } },
  });
  const latest = paid
    .filter(({ payment }) => countsInFounderGap(payment, input.since))
    .reduce<Date | null>(
      (end, { endsOn }) => (end === null || endsOn > end ? endsOn : end),
      null,
    );
  return latest === null ? null : civil(latest);
};

type FounderDeadline = { latestRealEnd: Date; deadline: Date };

const readDeadline = async (
  transaction: Transaction,
  input: { clientId: string; today: Date; held?: HeldFounder | null },
): Promise<FounderDeadline | null> => {
  const held =
    input.held === undefined
      ? await readHeldFounder(transaction, input.clientId)
      : input.held;
  if (held?.status !== FounderMembershipStatus.ACTIVE) return null;
  const latestRealEnd = await readLatestRealEnd(transaction, {
    clientId: input.clientId,
    since: held.since,
  });
  if (latestRealEnd === null) return null;
  const deadline = founderRenewalDeadline(
    latestRealEnd,
    await readFounderRules(transaction),
  );
  return civil(input.today) > deadline ? null : { latestRealEnd, deadline };
};

const isoDay = (date: Date): string => date.toISOString().slice(0, 10);

/** The last start that keeps her discount; null when there is none to keep. */
export const readFounderRenewalDeadline = async (
  transaction: Transaction,
  clientId: string,
  today: Date,
): Promise<string | null> => {
  const found = await readDeadline(transaction, { clientId, today });
  return found === null ? null : isoDay(found.deadline);
};

/**
 * That day for a Plan sold today. While her Plan runs there is none: one
 * bought in advance keeps the discount on any day she may choose (ADR-0013).
 */
export const readDiscountStartsBy = async (
  transaction: Transaction,
  input: { clientId: string; today: Date; held: HeldFounder | null },
): Promise<string | undefined> => {
  const found = await readDeadline(transaction, input);
  return found === null || civil(input.today) <= found.latestRealEnd
    ? undefined
    : isoDay(found.deadline);
};

// A future start that opens more than the allowed gap loses the membership.
// Pricing asks first, so an abandoned transfer pays list without losing the
// place. The loss is written when the sale is confirmed.
// soldOn is the day the next Plan was sold (booking ADR-0013); today when
// the sale is being made now.
export const founderGapWouldLose = async (
  transaction: Transaction,
  input: {
    clientId: string;
    nextStart: Date;
    today: Date;
    soldOn?: Date;
    held?: HeldFounder | null;
    rules?: FounderRules;
  },
): Promise<boolean> => {
  const held =
    input.held === undefined
      ? await readHeldFounder(transaction, input.clientId)
      : input.held;
  if (held?.status !== FounderMembershipStatus.ACTIVE) return false;
  const latestRealEnd = await readLatestRealEnd(transaction, {
    clientId: input.clientId,
    since: held.since,
  });
  const rules = input.rules ?? (await readFounderRules(transaction));
  const decision = decideFounderGap({
    today: civil(input.today),
    rules,
    membership: { status: 'active', lostAt: null },
    latestRealEnd,
    nextStart: civil(input.nextStart),
    nextSoldOn: civil(input.soldOn ?? input.today),
  });
  return decision.lose;
};

// A gapped transfer pays list and leaves the membership untouched. The loss
// is written later, when that sale is confirmed.
export const priceTransferForGap = async (
  transaction: Transaction,
  input: {
    clientId: string;
    nextStart: Date;
    today: Date;
    classAllowance: number;
    priceCentavos: number;
    now: Date;
    hidden: boolean;
    rules: SaleRules;
    held: HeldFounder | null;
    earlierPlanPayment: boolean;
  },
) =>
  priceFounderSale(transaction, {
    clientId: input.clientId,
    held: input.held,
    earlierPlanPayment: input.earlierPlanPayment,
    rules: input.rules,
    skipClaim: await founderGapWouldLose(transaction, input),
    classAllowance: input.classAllowance,
    priceCentavos: input.priceCentavos,
    creditAppliedCentavos: 0,
    now: input.now,
    courtesy: false,
    hidden: input.hidden,
    activate: false,
  });

export const loseFounderForGap = async (
  transaction: Transaction,
  input: {
    clientId: string;
    nextStart: Date;
    today: Date;
    soldOn?: Date;
    now: Date;
    recordNotification?: NotificationRecorder;
    held?: HeldFounder | null;
    rules?: FounderRules;
  },
): Promise<boolean> => {
  const recordNotification =
    input.recordNotification ?? defaultNotificationRecorder;
  if (!(await founderGapWouldLose(transaction, input))) return false;
  const held = await transaction.founderMembership.findFirstOrThrow({
    where: {
      clientId: input.clientId,
      deletedAt: null,
      status: FounderMembershipStatus.ACTIVE,
    },
    select: { id: true },
  });
  await transaction.founderMembership.update({
    where: { id: held.id },
    data: {
      status: FounderMembershipStatus.LOST,
      reason: 'gap',
      lostAt: input.now,
    },
  });
  await transaction.auditRecord.create({
    data: {
      actionCode: 'founder_membership.lost',
      outcome: AuditOutcome.SUCCEEDED,
      actorKind: AuditActorKind.SYSTEM,
      targetType: 'founder_membership',
      targetId: held.id,
      correlationId: held.id,
      occurredAt: input.now,
      metadata: { reason: 'gap' },
    },
  });
  const account = await transaction.account.findFirst({
    where: { clientId: input.clientId, deletedAt: null },
    select: { id: true },
  });
  const rules = input.rules ?? (await readFounderRules(transaction));
  if (account !== null) {
    await recordNotification(transaction, {
      accountId: account.id,
      category: 'reminder',
      type: 'founder_membership_lost',
      businessEventKey: discountLostKey(held.id, input.now),
      ...discountLostNotice(rules),
      destination: { type: 'subscription', id: null },
      occurredAt: input.now,
    });
  }
  return true;
};

// A transfer confirmed later is judged on the day it was sold (booking
// ADR-0013): the day she committed to its Purchase Intent, else the day the
// Payment was recorded.
export const loseFounderForGapOfSale = async (
  transaction: Transaction,
  input: {
    paymentId: string;
    clientId: string;
    nextStart: Date;
    today: Date;
    now: Date;
    rules: FounderRules;
  },
): Promise<boolean> => {
  const sold = await transaction.payment.findUniqueOrThrow({
    where: { id: input.paymentId },
    select: {
      createdAt: true,
      purchaseIntent: { select: { createdAt: true } },
    },
  });
  return loseFounderForGap(transaction, {
    clientId: input.clientId,
    nextStart: input.nextStart,
    today: input.today,
    soldOn: boliviaDate(sold.purchaseIntent?.createdAt ?? sold.createdAt),
    now: input.now,
    rules: input.rules,
  });
};
