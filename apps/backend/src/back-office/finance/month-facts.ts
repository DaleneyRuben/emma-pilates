import { nutritionistCostOfMonth } from '../../booking/evaluations/nutritionist-cost';
import { founderDiscount } from '../../booking/payments/founder-membership';
import { storeReviewExclusion } from '../../booking/payments/real-plan-sale';
import type { PrismaClient } from '../../generated/prisma/client';
import { boliviaInstant } from '../../time/bolivia-time';
import { settingsInForce } from '../settings-in-force';
import type { EightClassPlan } from './monthly-result';
import type { MonthFacts } from './prisma-finance';

const eightClasses = 8;

// The 8-class Plan on sale, at its price and at the founder price a sale
// charges.
const eightClassPlan = (
  plan: { priceCentavos: number } | null,
  founderPercent: number,
): EightClassPlan | null =>
  plan === null || plan.priceCentavos === 0
    ? null
    : {
        listPriceCentavos: plan.priceCentavos,
        founderPriceCentavos: founderDiscount({
          classAllowance: eightClasses,
          priceCentavos: plan.priceCentavos,
          percent: founderPercent,
        }).amountDueCentavos,
      };

// The one place Back Office asks Booking for a month's facts (ADR-0103).
export const monthFacts = async (
  prisma: PrismaClient,
  from: Date,
  until: Date,
): Promise<MonthFacts> => {
  // The month is cut in Bolivia time, and its tax is the one in force then.
  const window = {
    from: boliviaInstant(from, 0),
    until: boliviaInstant(until, 0),
  };
  const [settings, payments, nutritionistCostCentavos, plan] =
    await Promise.all([
      settingsInForce(prisma, window.until),
      prisma.payment.findMany({
        where: {
          state: 'CONFIRMED',
          decidedAt: { gte: window.from, lt: window.until },
          ...storeReviewExclusion,
        },
        select: { amountDueCentavos: true },
      }),
      nutritionistCostOfMonth(prisma, from),
      prisma.plan.findFirst({
        where: { classAllowance: eightClasses, hiddenAt: null },
        orderBy: [{ displayOrder: 'asc' }, { id: 'asc' }],
        select: { priceCentavos: true },
      }),
    ]);
  return {
    taxRatePercent: settings?.taxRatePercent ?? 16,
    cashIncomeCentavos: payments.reduce(
      (total, payment) => total + payment.amountDueCentavos,
      0,
    ),
    nutritionistCostCentavos,
    eightClassPlan: eightClassPlan(plan, settings?.founderDiscountPercent ?? 0),
  };
};
