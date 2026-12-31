import {
  BookingState,
  SessionCancellationCause,
  SessionState,
} from '../../generated/prisma/enums';
import type { Prisma } from '../../generated/prisma/client';
import { boliviaInstant } from '../../time/bolivia-time';
import type { AdministratorActor } from './administration-errors';

// Cancels a schedule's unbooked Sessions on [from, until) that have not
// started; booked or waitlisted ones stay, and so do those edited alone unless
// the series ends (ADR-0059).
// Ending or replacing a series withdraws with SCHEDULE_CHANGED; pausing it
// with SCHEDULE_PAUSED, so resuming restores exactly those (BKM-018).
export const withdrawSessions = async (
  transaction: Prisma.TransactionClient,
  input: {
    sessionScheduleId: string;
    from: Date;
    until: Date | null;
    cause: SessionCancellationCause;
    /** An edited class nobody booked goes too: the series ends for good. */
    withExceptions?: boolean;
  },
  actor: AdministratorActor,
  now: Date,
): Promise<{ cancelledSessions: number; keptSessions: number }> => {
  const range = {
    gte: boliviaInstant(input.from, 0),
    ...(input.until === null ? {} : { lt: boliviaInstant(input.until, 0) }),
  };
  const sessions = await transaction.session.findMany({
    where: {
      sessionScheduleId: input.sessionScheduleId,
      state: SessionState.SCHEDULED,
      // An edited class belongs to the date of the series it stands for, not
      // to the one it was moved to.
      ...(input.withExceptions === true
        ? {
            startsAt: { gt: now },
            OR: [
              { isException: false, startsAt: range },
              { isException: true, occurrenceStartsAt: range },
            ],
          }
        : { startsAt: { ...range, gt: now } }),
    },
    select: {
      id: true,
      isException: true,
      _count: {
        select: {
          bookings: { where: { state: BookingState.BOOKED } },
          waitlistEntries: { where: { closedAt: null } },
        },
      },
    },
  });
  const unbooked = sessions.filter(
    (session) =>
      (input.withExceptions === true || !session.isException) &&
      session._count.bookings === 0 &&
      session._count.waitlistEntries === 0,
  );
  if (unbooked.length > 0) {
    await transaction.session.updateMany({
      where: { id: { in: unbooked.map(({ id }) => id) } },
      data: {
        state: SessionState.CANCELLED,
        cancellationCause: input.cause,
        cancelledAt: now,
        cancelledByAccountId: actor.accountId,
      },
    });
  }
  return {
    cancelledSessions: unbooked.length,
    keptSessions: sessions.length - unbooked.length,
  };
};
