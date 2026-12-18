import type { Prisma } from '../../generated/prisma/client';
import {
  attendanceOf,
  type EvaluationAttendance,
} from './evaluation-attendance';

type Reader = Pick<Prisma.TransactionClient, 'evaluation'>;

export type HeldEvaluation = {
  id: string;
  nutritionistStaffMemberId: string;
  startsAt: Date;
  clientName: string;
  // «Asistió», «Faltó» or unmarked (null); every one is paid (owner,
  // 2026-12-17, follow-up 339a answer 1).
  attendance: EvaluationAttendance;
};

// Booking's read of a month's Evaluations each Nutritionist held, for her pay
// (owner, 2026-11-28). Held as BKO-005 counts it (a cost was written and it
// was not cancelled), already started, its slot not released for another
// day; one the Client missed without notice is held too. Back Office asks
// through this slice and never reads the evaluation table itself (ADR-0103).
export const nutritionistEvaluationsOfMonth = async (
  reader: Reader,
  input: { month: Date; now: Date },
): Promise<HeldEvaluation[]> => {
  const rows = await reader.evaluation.findMany({
    where: {
      nutritionistCostCentavos: { not: null },
      state: { in: ['BOOKED', 'NO_SHOW'] },
      slotReleasedAt: null,
      slot: { localMonth: input.month, startsAt: { lt: input.now } },
    },
    orderBy: [{ slot: { startsAt: 'asc' } }, { id: 'asc' }],
    select: {
      id: true,
      state: true,
      attendedAt: true,
      client: { select: { name: true } },
      slot: { select: { startsAt: true, nutritionistStaffMemberId: true } },
    },
  });
  return rows.map((row) => ({
    id: row.id,
    nutritionistStaffMemberId: row.slot.nutritionistStaffMemberId,
    startsAt: row.slot.startsAt,
    clientName: row.client.name,
    attendance: attendanceOf(row),
  }));
};
