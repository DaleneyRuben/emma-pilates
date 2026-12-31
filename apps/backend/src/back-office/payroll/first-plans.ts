import type { PrismaClient } from '../../generated/prisma/client';
import { realPlanSaleWhere } from '../../booking/payments/real-plan-sale';
import { boliviaDate, boliviaMonth } from '../../time/bolivia-time';

export type FirstPlan = {
  clientId: string;
  clientName: string;
  planName: string;
  decidedAt: Date;
  amountDueCentavos: number;
  durationDays: number;
  classAllowance: number;
};

const voidedInItsMonth = (sale: {
  decidedAt: Date | null;
  voidedAt: Date | null;
}): boolean =>
  sale.voidedAt !== null &&
  boliviaMonth(sale.voidedAt).getTime() ===
    boliviaMonth(sale.decidedAt as Date).getTime();

type VoidedSale = {
  id: string;
  clientId: string;
  decidedAt: Date | null;
  voidedAt: Date | null;
};

// A Trainer paid by day, week or quincena may have been paid the commission
// of a sale before it was voided. Those sales stay their Client's first.
const readCommissionedBeforeVoid = async (
  prisma: PrismaClient,
  voided: VoidedSale[],
): Promise<Set<string>> => {
  if (voided.length === 0) return new Set();
  const brought = await prisma.clientAcquisition.findMany({
    where: {
      deletedAt: null,
      channel: 'TRAINER',
      clientId: { in: voided.map(({ clientId }) => clientId) },
      referrerStaffMemberId: { not: null },
    },
    select: { clientId: true, referrerStaffMemberId: true },
  });
  const trainerOf = new Map(
    brought.map((row) => [row.clientId, row.referrerStaffMemberId as string]),
  );
  const approved = await prisma.payStatement.findMany({
    where: {
      staffMemberId: { in: [...new Set(trainerOf.values())] },
      state: 'APPROVED',
      deletedAt: null,
      lines: { some: { kind: 'COMMISSION', deletedAt: null } },
    },
    select: {
      staffMemberId: true,
      periodStart: true,
      periodEnd: true,
      approvedAt: true,
    },
  });
  return new Set(
    voided
      .filter((sale) => {
        const soldOn = boliviaDate(sale.decidedAt as Date);
        return approved.some(
          (statement) =>
            statement.staffMemberId === trainerOf.get(sale.clientId) &&
            statement.periodStart <= soldOn &&
            statement.periodEnd > soldOn &&
            (statement.approvedAt as Date) < (sale.voidedAt as Date),
        );
      })
      .map(({ id }) => id),
  );
};

// A Client's first real Plan (booking's real-sale rule). A first sale voided
// after its month was over stays her first, since its commission may have
// been paid, so a later sale opens no second one. So does one voided within
// its month once its Trainer was paid for it.
export const readFirstPlans = async (
  prisma: PrismaClient,
): Promise<Map<string, FirstPlan>> => {
  const sales = await prisma.payment.findMany({
    where: {
      ...realPlanSaleWhere,
      state: { in: ['CONFIRMED', 'VOIDED'] },
      decidedAt: { not: null },
    },
    select: {
      id: true,
      clientId: true,
      client: { select: { name: true } },
      planNameSnapshot: true,
      state: true,
      decidedAt: true,
      voidedAt: true,
      amountDueCentavos: true,
      durationDaysSnapshot: true,
      classAllowanceSnapshot: true,
    },
    orderBy: [{ decidedAt: 'asc' }, { id: 'asc' }],
  });
  const corrected = sales.filter(
    (sale) => sale.state === 'VOIDED' && voidedInItsMonth(sale),
  );
  const commissioned = await readCommissionedBeforeVoid(prisma, corrected);
  const skipped = new Set(
    corrected.map(({ id }) => id).filter((id) => !commissioned.has(id)),
  );
  const firsts = new Map<string, FirstPlan | null>();
  for (const sale of sales) {
    if (firsts.has(sale.clientId)) continue;
    // Voided within the month it was sold, before any pay for it was
    // approved: the next real Plan is her first.
    if (skipped.has(sale.id)) continue;
    firsts.set(
      sale.clientId,
      sale.state === 'VOIDED'
        ? null
        : {
            clientId: sale.clientId,
            clientName: sale.client.name,
            planName: sale.planNameSnapshot,
            decidedAt: sale.decidedAt as Date,
            amountDueCentavos: sale.amountDueCentavos,
            durationDays: sale.durationDaysSnapshot,
            classAllowance: sale.classAllowanceSnapshot,
          },
    );
  }
  return new Map(
    [...firsts].flatMap(([clientId, first]) =>
      first === null ? [] : [[clientId, first] as const],
    ),
  );
};
