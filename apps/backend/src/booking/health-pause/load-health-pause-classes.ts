import type { Prisma } from '../../generated/prisma/client';
import {
  AttendanceOutcome,
  BookingCancellationCause,
  BookingState,
} from '../../generated/prisma/client';
import { boliviaInstant } from '../../time/bolivia-time';
import { isInsideCancellationWindow } from '../studio-settings/studio-settings';
import type { HealthPauseClass } from './plan-health-pause';
import type { StoredHealthPause } from './stored-health-pause';

type Transaction = Prisma.TransactionClient;

// The class of a late cancellation is spent, and nothing on the row says so:
// it is judged again with the Cancellation Window in force that day. An
// approved Freeze cancels with the same cause and did return it.
export const loadHealthPauseClasses = async (
  transaction: Transaction,
  input: {
    clientId: string;
    since: Date;
    current: StoredHealthPause | null;
    freezeDecisions: ReadonlySet<number>;
  },
): Promise<{ classes: HealthPauseClass[]; sessionOf: Map<string, string> }> => {
  const [bookings, versions] = await Promise.all([
    transaction.booking.findMany({
      where: {
        clientId: input.clientId,
        session: { startsAt: { gte: boliviaInstant(input.since, 0) } },
        OR: [
          { state: BookingState.BOOKED },
          {
            state: BookingState.CANCELLED,
            cancellationCause: BookingCancellationCause.CLIENT_REQUEST,
          },
        ],
      },
      orderBy: { session: { startsAt: 'asc' } },
      select: {
        id: true,
        sessionId: true,
        subscriptionId: true,
        state: true,
        cancelledAt: true,
        session: { select: { startsAt: true } },
        attendanceRecord: { select: { outcome: true } },
        healthPauseReturns: {
          where: { countedAgainAt: null },
          select: { healthPauseId: true, cause: true },
        },
      },
    }),
    transaction.studioSettingsVersion.findMany({
      orderBy: { version: 'desc' },
      select: { createdAt: true, cancellationWindowMinutes: true },
    }),
  ]);
  const windowAt = (instant: Date): number =>
    (versions.find((version) => version.createdAt <= instant) ??
      versions.at(-1))!.cancellationWindowMinutes;
  const classes = bookings.flatMap((booking): HealthPauseClass[] => {
    const returned = booking.healthPauseReturns[0];
    const own =
      returned !== undefined && returned.healthPauseId === input.current?.id;
    if (returned !== undefined && (!own || returned.cause === 'cancelled')) {
      return [];
    }
    const { startsAt } = booking.session;
    if (booking.state === BookingState.CANCELLED) {
      const cancelledAt = booking.cancelledAt!;
      const late =
        own ||
        (!input.freezeDecisions.has(cancelledAt.getTime()) &&
          isInsideCancellationWindow(
            startsAt,
            cancelledAt,
            windowAt(cancelledAt),
          ));
      if (!late) return [];
    }
    const outcome = booking.attendanceRecord?.outcome;
    return [
      {
        bookingId: booking.id,
        subscriptionId: booking.subscriptionId,
        startsAt,
        state:
          booking.state === BookingState.BOOKED ? 'booked' : 'cancelled_late',
        attendance:
          outcome === undefined
            ? null
            : outcome === AttendanceOutcome.ATTENDED
              ? 'attended'
              : 'no_show',
        ...(own ? { returnedByPause: true } : {}),
      },
    ];
  });
  return {
    classes,
    sessionOf: new Map(
      bookings.map((booking) => [booking.id, booking.sessionId]),
    ),
  };
};
