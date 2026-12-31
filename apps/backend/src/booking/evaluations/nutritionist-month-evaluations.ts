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

// Held as BKO-005 counts it: a cost was written, it was not cancelled and its
// slot was not released for another day. A missed one is held too.
const held = {
  nutritionistCostCentavos: { not: null },
  state: { in: ['BOOKED', 'NO_SHOW'] },
  slotReleasedAt: null,
} satisfies Prisma.EvaluationWhereInput;

// Booking's read of a month's Evaluations each Nutritionist held, for her pay
// (owner, 2026-11-28), those already started. Back Office asks
// through this slice and never reads the evaluation table itself (ADR-0103).
export const nutritionistEvaluationsOfMonth = async (
  reader: Reader,
  input: { month: Date; now: Date },
): Promise<HeldEvaluation[]> => {
  const rows = await reader.evaluation.findMany({
    where: {
      ...held,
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

/** Those one Nutritionist already held, in the months before `before`. */
export const nutritionistEvaluationsBefore = (
  reader: Reader,
  input: { nutritionistStaffMemberId: string; before?: Date; now: Date },
): Promise<{ id: string; startsAt: Date }[]> =>
  reader.evaluation
    .findMany({
      where: {
        ...held,
        slot: {
          nutritionistStaffMemberId: input.nutritionistStaffMemberId,
          startsAt: { lt: input.now },
          ...(input.before === undefined
            ? {}
            : { localMonth: { lt: input.before } }),
        },
      },
      orderBy: [{ slot: { startsAt: 'asc' } }, { id: 'asc' }],
      select: { id: true, slot: { select: { startsAt: true } } },
    })
    .then((rows) =>
      rows.map(({ id, slot }) => ({ id, startsAt: slot.startsAt })),
    );
