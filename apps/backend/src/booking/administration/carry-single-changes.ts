import {
  SessionCancellationCause,
  SessionState,
} from '../../generated/prisma/enums';
import type { Prisma } from '../../generated/prisma/client';
import {
  boliviaDate,
  boliviaInstant,
  isoWeekday,
} from '../../time/bolivia-time';

const minuteMs = 60_000;

type Replacement = {
  id: string;
  branchId: string;
  trainerStaffMemberId: string;
  weekday: number;
  startsAtLocal: Date;
  durationMinutes: number;
};

// ADR-0059: a class cancelled or changed alone stays so when its series is
// replaced. Its row takes the replacement's occurrence of that same day, so
// the unique schedule/occurrence index keeps the day from being created again,
// now or by the hourly job. A class kept for its Bookings hands its day over
// only when the replacement's class would cross it; otherwise both are given.
// Answers the occurrences settled by a change made alone.
export const carrySingleChanges = async (
  transaction: Prisma.TransactionClient,
  input: { sessionScheduleId: string; from: Date; replacement: Replacement },
): Promise<Date[]> => {
  const { replacement } = input;
  const sessions = await transaction.session.findMany({
    where: {
      sessionScheduleId: input.sessionScheduleId,
      occurrenceStartsAt: { gte: boliviaInstant(input.from, 0) },
      OR: [
        { state: { not: SessionState.CANCELLED } },
        {
          cancellationCause: {
            notIn: [
              SessionCancellationCause.SCHEDULE_CHANGED,
              SessionCancellationCause.SCHEDULE_PAUSED,
            ],
          },
        },
      ],
    },
    select: {
      id: true,
      branchId: true,
      trainerStaffMemberId: true,
      occurrenceStartsAt: true,
      startsAt: true,
      endsAt: true,
      state: true,
      isException: true,
    },
  });
  const minutes =
    replacement.startsAtLocal.getUTCHours() * 60 +
    replacement.startsAtLocal.getUTCMinutes();
  const settled: Date[] = [];
  for (const session of sessions) {
    const day = boliviaDate(session.occurrenceStartsAt!);
    if (isoWeekday(day) !== replacement.weekday) continue;
    const occurrence = boliviaInstant(day, minutes);
    const changedAlone =
      session.isException || session.state === SessionState.CANCELLED;
    const crosses =
      (session.branchId === replacement.branchId ||
        session.trainerStaffMemberId === replacement.trainerStaffMemberId) &&
      session.startsAt.getTime() <
        occurrence.getTime() + replacement.durationMinutes * minuteMs &&
      session.endsAt > occurrence;
    if (!changedAlone && !crosses) continue;
    await transaction.session.update({
      where: { id: session.id },
      data: {
        sessionScheduleId: replacement.id,
        occurrenceStartsAt: occurrence,
      },
    });
    if (changedAlone) settled.push(occurrence);
  }
  return settled;
};
