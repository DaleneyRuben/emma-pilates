import type { Prisma, PrismaClient } from '../../generated/prisma/client';
import { PaymentMethod, PaymentState } from '../../generated/prisma/enums';

type Database = Prisma.TransactionClient | PrismaClient;

// Cash in the drawer: a confirmed cash Payment, and a voided one too, since a
// void returns no money (owner decision 4, 2026-10-28). The voided part is
// shown on its own line; money given back is recorded as an outflow.
export const cashIncome = (branchId: string, from: Date, until: Date) =>
  ({
    method: PaymentMethod.CASH,
    state: { in: [PaymentState.CONFIRMED, PaymentState.VOIDED] },
    collectedAtBranchId: branchId,
    decidedAt: { gte: from, lt: until },
  }) satisfies Prisma.PaymentWhereInput;

/** The day's cash at the Branch, with its voided part. */
export const sumCash = async (
  database: Database,
  branchId: string,
  from: Date,
  until: Date,
) => {
  const [total, voided] = await Promise.all([
    database.payment.aggregate({
      where: cashIncome(branchId, from, until),
      _sum: { amountDueCentavos: true },
      _count: { _all: true },
    }),
    database.payment.aggregate({
      where: {
        ...cashIncome(branchId, from, until),
        state: PaymentState.VOIDED,
      },
      _sum: { amountDueCentavos: true },
    }),
  ]);
  return {
    expectedCentavos: total._sum.amountDueCentavos ?? 0,
    cashPaymentCount: total._count._all,
    voidedCashCentavos: voided._sum.amountDueCentavos ?? 0,
  };
};
