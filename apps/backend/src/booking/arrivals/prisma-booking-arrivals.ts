import type { Prisma, PrismaClient } from '../../generated/prisma/client';
import { retrySerializable } from '../../database/retry-serializable';
import { redraftTrainerPayOfSession } from '../../back-office/payroll/trainer-statement-redraft';
import type { AuthenticatedPrincipal } from '../../system-identity/authentication/resolve-authenticated-principal';
import { AdministrationError } from '../administration/administration-errors';
import { arrivalChange, type ArrivalIntent } from './booking-arrivals';

// Runs after an arrival changes, inside its transaction: the attendance
// review of the Session follows the front desk (staff usability scenario 6).
export type AfterArrivalChange = (
  transaction: Prisma.TransactionClient,
  sessionId: string,
  now: Date,
) => Promise<void>;

export type BookingArrivals = {
  change: (
    bookingId: string,
    intent: ArrivalIntent,
    principal: AuthenticatedPrincipal,
  ) => Promise<{ arrivedAt: Date | null }>;
};

const bookingStates = {
  BOOKED: 'booked',
  CANCELLED: 'cancelled',
  RESCHEDULED: 'rescheduled',
} as const;

export const createPrismaBookingArrivals = (
  prisma: PrismaClient,
  now: () => Date = () => new Date(),
  afterChange: AfterArrivalChange = async () => {},
): BookingArrivals => ({
  change: async (bookingId, intent, principal) => {
    let changedSessionId: string | null = null;
    const result = await retrySerializable(() =>
      prisma.$transaction(
        async (transaction) => {
          const instant = now();
          const booking = await transaction.booking.findUnique({
            where: { id: bookingId },
            select: {
              state: true,
              sessionId: true,
              session: {
                select: { state: true, branchId: true, startsAt: true },
              },
              arrivals: {
                where: { deletedAt: null },
                select: { id: true, recordedAt: true },
              },
            },
          });
          if (booking === null) {
            const assistant =
              principal.identity.kind === 'staff' &&
              principal.identity.role === 'assistant';
            throw new AdministrationError(
              assistant ? 'booking_not_found' : 'administration_access_denied',
            );
          }
          const live = booking.arrivals[0] ?? null;
          const change = arrivalChange(
            principal,
            {
              bookingState: bookingStates[booking.state],
              sessionState:
                booking.session.state === 'SCHEDULED'
                  ? 'scheduled'
                  : 'cancelled',
              branchId: booking.session.branchId,
              startsAt: booking.session.startsAt,
              liveArrival: live !== null,
            },
            instant,
            intent,
          );
          if (change === 'nothing') {
            return { arrivedAt: live?.recordedAt ?? null };
          }
          if (change === 'record') {
            await transaction.bookingArrival.create({
              data: {
                bookingId,
                recordedByAccountId: principal.accountId,
                recordedAt: instant,
              },
            });
          } else {
            await transaction.bookingArrival.update({
              where: { id: live.id },
              data: {
                deletedAt: instant,
                deletedByAccountId: principal.accountId,
              },
            });
          }
          await afterChange(transaction, booking.sessionId, instant);
          changedSessionId = booking.sessionId;
          return { arrivedAt: change === 'record' ? instant : null };
        },
        { isolationLevel: 'Serializable' },
      ),
    );
    // An arrival can change what the class pays the Trainer (tester, round 4).
    if (changedSessionId !== null) {
      await redraftTrainerPayOfSession(prisma, changedSessionId, now());
    }
    return result;
  },
});
