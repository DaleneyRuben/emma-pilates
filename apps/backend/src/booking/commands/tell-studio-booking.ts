import type { Prisma } from '../../generated/prisma/client';
import type { NotificationRecorder } from '../../notifications/prisma-notification-store';
import type { AuthenticatedPrincipal } from '../../system-identity/authentication/resolve-authenticated-principal';
import { studioBookingNotice } from '../sessions/class-notices';

/**
 * V02-12 (owner, 2026-12-30): tells a Client what the studio booked or
 * cancelled for her. What she does herself she already sees on her screen.
 */
export const tellStudioBooking = async (
  transaction: Prisma.TransactionClient,
  input: { bookingId: string; happened: 'made' | 'cancelled' },
  principal: AuthenticatedPrincipal,
  dependencies: { now: () => Date; recordNotification: NotificationRecorder },
): Promise<void> => {
  if (principal.identity.kind !== 'staff') return;
  const booking = await transaction.booking.findUniqueOrThrow({
    where: { id: input.bookingId },
    select: {
      client: { select: { account: { select: { id: true } } } },
      session: {
        select: {
          id: true,
          startsAt: true,
          classType: { select: { name: true } },
        },
      },
    },
  });
  if (booking.client.account === null) return;
  await dependencies.recordNotification(
    transaction,
    studioBookingNotice({
      ...input,
      accountId: booking.client.account.id,
      sessionId: booking.session.id,
      classTypeName: booking.session.classType.name,
      startsAt: booking.session.startsAt,
      occurredAt: dependencies.now(),
    }),
  );
};
