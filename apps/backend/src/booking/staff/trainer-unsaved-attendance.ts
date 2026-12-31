import type { Prisma } from '../../generated/prisma/client';
import { attendanceMissing } from '../trainer-schedule-sessions';

export type TrainerPendingAttendance = {
  classTypeName: string;
  startsAt: Date;
  /** The others without it, besides the oldest. */
  moreClasses: number;
};

/**
 * V03-05 (owner, 2026-12-31): the classes a Trainer still owes Attendance to,
 * from their start on. Only she saves it, and an unsaved one holds her pay.
 */
export const findUnsavedAttendance = async (
  client: Prisma.TransactionClient,
  input: { staffMemberId: string; now: Date },
): Promise<TrainerPendingAttendance | null> => {
  const where = {
    trainerStaffMemberId: input.staffMemberId,
    startsAt: { lte: input.now },
    ...attendanceMissing,
  } satisfies Prisma.SessionWhereInput;
  const oldest = await client.session.findFirst({
    where,
    orderBy: [{ startsAt: 'asc' }, { id: 'asc' }],
    select: { startsAt: true, classType: { select: { name: true } } },
  });
  if (oldest === null) return null;
  return {
    classTypeName: oldest.classType.name,
    startsAt: oldest.startsAt,
    moreClasses: (await client.session.count({ where })) - 1,
  };
};
