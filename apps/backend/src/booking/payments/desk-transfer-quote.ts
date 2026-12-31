import type { Prisma } from '../../generated/prisma/client';
import type { CreditLedgerEntryKind } from '../../generated/prisma/client';
import { summarizeCredit } from './credit-summary';
import { assertExpectedAmount } from './expected-amount';
import { priceTransferForGap } from './founder-gap';
import {
  activeSubscriptionOf,
  lockBuyer,
  requireLiveBuyer,
} from './lock-buyer';
import {
  allocateStartDate,
  parseRequestedStartDate,
  todayOf,
} from './prisma-start-date-allocation';
import { evaluatePurchaseEligibility } from './purchase-eligibility';
import { requirePlansOnSale } from './require-plans-on-sale';
import { readSaleRules } from './sale-rules';

/**
 * What a QR sale at the desk costs right now, and whether it can be made: the
 * same answer when the QR is shown and when its receipt is sent. It writes
 * nothing, and refuses a price that is not the one reception saw.
 */
export const quoteDeskTransfer = async (
  transaction: Prisma.TransactionClient,
  input: {
    clientId: string;
    planId: string;
    startsOn?: string;
    expectedAmountCentavos?: number;
    now: Date;
  },
) => {
  const { clientId, now } = input;
  await requirePlansOnSale(transaction, now);
  const buyer = await lockBuyer(transaction, { clientId, now });
  requireLiveBuyer(buyer);
  const plan = await transaction.plan.findUnique({
    where: { id: input.planId },
    select: {
      id: true,
      name: true,
      durationDays: true,
      weeklyClassCap: true,
      classAllowance: true,
      priceCentavos: true,
      hiddenAt: true,
    },
  });
  const active = await activeSubscriptionOf(transaction, buyer, now);
  const today = todayOf(now);
  const { subscriptionIdToExpire } = evaluatePurchaseEligibility({
    ...buyer,
    today,
    plan,
    activeSubscription: active,
  });
  // evaluatePurchaseEligibility has thrown when the Plan is not purchasable.
  const sold = plan!;
  const rules = await readSaleRules(transaction);
  const allocated = allocateStartDate({
    today,
    requested: parseRequestedStartDate(input.startsOn),
    rules,
    active,
    futureSubscriptionId: buyer.futureSubscriptionId,
  });
  const entries = await transaction.creditLedgerEntry.findMany({
    where: { clientId },
    select: { kind: true, amountCentavos: true },
  });
  const credit = summarizeCredit(
    entries.map((entry) => ({
      kind: entry.kind.toLowerCase() as Lowercase<CreditLedgerEntryKind>,
      amountCentavos: entry.amountCentavos,
    })),
  );
  const priced = await priceTransferForGap(transaction, {
    clientId,
    nextStart: allocated.startsOn,
    today,
    classAllowance: sold.classAllowance,
    priceCentavos: sold.priceCentavos,
    now,
    hidden: sold.hiddenAt !== null,
    rules,
    held: buyer.heldFounder,
    earlierPlanPayment: buyer.earlierPlanPayment,
  });
  const reserved = Math.min(
    credit.availableCentavos,
    sold.priceCentavos - priced.discountCentavos,
  );
  const amountDueCentavos =
    sold.priceCentavos - priced.discountCentavos - reserved;
  assertExpectedAmount({
    expected: input.expectedAmountCentavos,
    plan: sold,
    priced: { ...priced, amountDueCentavos },
    buyer,
    discountPercent: rules.founderDiscountPercent,
    lowerIsFine: false,
  });
  return {
    plan: sold,
    priced,
    allocated,
    reserved,
    amountDueCentavos,
    subscriptionIdToExpire,
    heldFounder: buyer.heldFounder,
    keptPlaceUntil: buyer.keptPlaceUntil,
  };
};
