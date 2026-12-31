import { retrySerializable } from '../../database/retry-serializable';
import { StaffRole } from '../../generated/prisma/enums';
import type { Prisma, PrismaClient } from '../../generated/prisma/client';
import { boliviaDate } from '../../time/bolivia-time';
import {
  materializeSchedule,
  type MaterializableSchedule,
} from '../sessions/prisma-session-materializer';
import { AdministrationError, databaseCause } from './administration-errors';

type Transaction = Prisma.TransactionClient;

// The schedule writes the single and the batch create share (WEB-025).
export type ScheduleInput = {
  branchId: string;
  classTypeId: string;
  trainerStaffMemberId: string;
  weekday: number;
  startsAtLocal: string;
  durationMinutes: number;
  capacity: number;
};

const serializable = { isolationLevel: 'Serializable' } as const;

// How long a Session or weekly row may last (booking ADR-0004).
export const isSessionLength = (minutes: number): boolean =>
  Number.isInteger(minutes) && minutes >= 5 && minutes <= 240;

export const scheduleSelect = {
  id: true,
  branchId: true,
  classTypeId: true,
  trainerStaffMemberId: true,
  weekday: true,
  startsAtLocal: true,
  durationMinutes: true,
  capacity: true,
  effectiveFrom: true,
  effectiveUntil: true,
  pausedFrom: true,
  pausedUntil: true,
  classType: { select: { name: true } },
} satisfies Prisma.SessionScheduleSelect;

const wallClock = (localTime: string): Date => {
  const match = /^(\d{2}):(\d{2})$/.exec(localTime);
  const hours = Number(match?.[1]);
  const minutes = Number(match?.[2]);
  if (match === null || hours > 23 || minutes > 59) {
    throw new AdministrationError('invalid_schedule');
  }
  return new Date(Date.UTC(1970, 0, 1, hours, minutes));
};

// Overlaps with another scheduled Session surface as exclusion violations.
const translate = (error: unknown): never => {
  const cause = databaseCause(error);
  if (
    cause.includes('sessions_branch_no_overlap') ||
    cause.includes('sessions_trainer_no_overlap')
  ) {
    throw new AdministrationError('session_overlap');
  }
  if (cause.includes('violates check constraint')) {
    throw new AdministrationError('invalid_schedule');
  }
  throw error;
};

export const scheduleTransaction =
  (prisma: PrismaClient) =>
  <Result>(
    work: (transaction: Transaction) => Promise<Result>,
  ): Promise<Result> =>
    retrySerializable(() => prisma.$transaction(work, serializable)).catch(
      translate,
    );

// BKM-001: an active Branch and Class Type, and a Trainer assigned there.
export const requireAssignable = async (
  transaction: Transaction,
  input: {
    branchId: string;
    classTypeId: string;
    trainerStaffMemberId: string;
  },
  // A class already on the schedule is still held after its type is archived.
  { existingClass = false } = {},
) => {
  const [branch, classType, trainer] = await Promise.all([
    transaction.branch.findUnique({
      where: { id: input.branchId },
      select: { archivedAt: true },
    }),
    transaction.classType.findUnique({
      where: { id: input.classTypeId },
      select: { archivedAt: true, name: true },
    }),
    transaction.staffMember.findUnique({
      where: { id: input.trainerStaffMemberId },
      select: {
        role: true,
        account: { select: { disabledAt: true } },
        branchAssignments: {
          where: { branchId: input.branchId, deletedAt: null },
          select: { branchId: true },
        },
      },
    }),
  ]);
  if (branch === null || branch.archivedAt !== null) {
    throw new AdministrationError('branch_not_found');
  }
  if (classType === null || (classType.archivedAt !== null && !existingClass)) {
    throw new AdministrationError('class_type_not_found');
  }
  if (
    trainer === null ||
    trainer.role !== StaffRole.TRAINER ||
    trainer.account?.disabledAt != null ||
    trainer.branchAssignments.length === 0
  ) {
    throw new AdministrationError('trainer_not_assignable');
  }
  return classType;
};

// BKM-018: a series' «Vigente hasta» is an exclusive end after its start.
export const requireEndAfterStart = (input: {
  effectiveFrom: Date;
  effectiveUntil?: Date | null;
}) => {
  if (
    input.effectiveUntil !== undefined &&
    input.effectiveUntil !== null &&
    input.effectiveUntil <= input.effectiveFrom
  ) {
    throw new AdministrationError('effective_date_invalid');
  }
};

// `settle` answers the occurrences the new series must leave as they are.
export const createAndMaterialize = async (
  transaction: Transaction,
  input: ScheduleInput & {
    effectiveFrom: Date;
    effectiveUntil: Date | null;
    pausedFrom?: Date | null;
    pausedUntil?: Date | null;
  },
  now: Date,
  settle?: (schedule: MaterializableSchedule) => Promise<Date[]>,
) => {
  const schedule = await transaction.sessionSchedule.create({
    data: {
      branchId: input.branchId,
      classTypeId: input.classTypeId,
      trainerStaffMemberId: input.trainerStaffMemberId,
      weekday: input.weekday,
      startsAtLocal: wallClock(input.startsAtLocal),
      durationMinutes: input.durationMinutes,
      capacity: input.capacity,
      effectiveFrom: input.effectiveFrom,
      effectiveUntil: input.effectiveUntil,
      pausedFrom: input.pausedFrom ?? null,
      pausedUntil: input.pausedUntil ?? null,
    },
    select: scheduleSelect,
  });
  const counts = await materializeSchedule(
    transaction,
    schedule,
    { today: boliviaDate(now), now },
    await settle?.(schedule),
  );
  return { schedule, ...counts };
};

/**
 * A series saved again after a lost answer is the one already there (ADR-0060):
 * its twin would open every class cancelled on the first one again.
 */
export const createOnce = async (
  transaction: Transaction,
  input: ScheduleInput & { effectiveFrom: Date; effectiveUntil: Date | null },
  now: Date,
) => {
  const schedule = await transaction.sessionSchedule.findFirst({
    where: {
      branchId: input.branchId,
      classTypeId: input.classTypeId,
      trainerStaffMemberId: input.trainerStaffMemberId,
      weekday: input.weekday,
      startsAtLocal: wallClock(input.startsAtLocal),
      durationMinutes: input.durationMinutes,
      capacity: input.capacity,
      effectiveFrom: input.effectiveFrom,
      effectiveUntil: input.effectiveUntil,
      pausedFrom: null,
    },
    orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    select: scheduleSelect,
  });
  if (schedule === null) return createAndMaterialize(transaction, input, now);
  const created = await transaction.session.count({
    where: { sessionScheduleId: schedule.id },
  });
  return { schedule, created, skipped: 0 };
};

type Pause = { pausedFrom: Date | null; pausedUntil: Date | null };

// BKM-018: the part of a pause inside a series' range [from, until), so a
// series ended or replaced while paused keeps only its own share of it.
export const pauseWithin = (
  pause: Pause,
  range: { from: Date | null; until: Date | null },
): Pause => {
  if (pause.pausedFrom === null) return { pausedFrom: null, pausedUntil: null };
  const from =
    range.from !== null && range.from > pause.pausedFrom
      ? range.from
      : pause.pausedFrom;
  const until =
    range.until === null ||
    (pause.pausedUntil !== null && pause.pausedUntil < range.until)
      ? pause.pausedUntil
      : range.until;
  return until !== null && until <= from
    ? { pausedFrom: null, pausedUntil: null }
    : { pausedFrom: from, pausedUntil: until };
};
