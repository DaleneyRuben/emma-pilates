import type { Prisma } from '../../generated/prisma/client';
import { boliviaDate } from '../../time/bolivia-time';

type Reader = Pick<Prisma.TransactionClient, 'evaluation'>;

// Booking's read for one month's Nutritionist cost. Back Office asks through
// this slice and never reads the evaluation table itself (ADR-0103).
export const nutritionistCostOfMonth = async (
  reader: Reader,
  month: Date,
): Promise<number> => {
  const rows = await reader.evaluation.findMany({
    where: {
      nutritionistCostCentavos: { not: null },
      state: { not: 'CANCELLED' },
      slot: { localMonth: month },
    },
    select: { nutritionistCostCentavos: true },
  });
  return rows.reduce(
    (total, row) => total + (row.nutritionistCostCentavos ?? 0),
    0,
  );
};

export type ConsultationCost = {
  evaluationId: string;
  staffMemberId: string;
  /** The Bolivia civil day it is held. */
  day: Date;
  costCentavos: number;
};

// The month's consultations one by one, so Back Office can tell which are
// already paid. One whose slot was released for another day is never owed,
// as her pay counts it (nutritionist-month-evaluations.ts).
export const consultationCostsOfMonth = async (
  reader: Reader,
  month: Date,
): Promise<ConsultationCost[]> => {
  const rows = await reader.evaluation.findMany({
    where: {
      nutritionistCostCentavos: { not: null },
      state: { not: 'CANCELLED' },
      slotReleasedAt: null,
      slot: { localMonth: month },
    },
    select: {
      id: true,
      nutritionistCostCentavos: true,
      slot: { select: { startsAt: true, nutritionistStaffMemberId: true } },
    },
  });
  return rows.map((row) => ({
    evaluationId: row.id,
    staffMemberId: row.slot.nutritionistStaffMemberId,
    day: boliviaDate(row.slot.startsAt),
    costCentavos: row.nutritionistCostCentavos ?? 0,
  }));
};
