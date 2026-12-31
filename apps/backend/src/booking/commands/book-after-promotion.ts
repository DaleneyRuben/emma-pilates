import type { Prisma } from '../../generated/prisma/client';
import type { AuthenticatedPrincipal } from '../../system-identity/authentication/resolve-authenticated-principal';
import { executeCreate } from './execute-create-booking';
import { tellStudioBooking } from './tell-studio-booking';
import {
  promoteWaitlistInTransaction,
  type WaitlistPromotionDependencies,
} from './waitlist-promotion';

// What booking a Session answers to a Client who holds a place in it. Each is
// thrown after the access checks.
const alreadyHerPlace = new Set([
  'Session is full',
  'No eligible Subscription',
  'guest_pass_already_used',
  'Client already has an overlapping Booking',
]);

/**
 * The Waitlist goes first, then she books. When that promotion gave the place
 * to her, that Booking is the answer: a guest skipped for the last place who
 * buys a Plan is promoted the moment she books it. Answers null when the
 * Session is full, so the promotions of others are kept.
 */
export const bookAfterPromotion = async (
  transaction: Prisma.TransactionClient,
  command: { sessionId: string; clientId?: string },
  principal: AuthenticatedPrincipal,
  dependencies: WaitlistPromotionDependencies,
): Promise<{ id: string } | null> => {
  const promotions = await promoteWaitlistInTransaction(
    transaction,
    command.sessionId,
    dependencies,
  );
  try {
    const booking = await executeCreate(
      transaction,
      command,
      principal,
      dependencies.now,
    );
    await tellStudioBooking(
      transaction,
      { bookingId: booking.id, happened: 'made' },
      principal,
      dependencies,
    );
    return booking;
  } catch (error) {
    if (!(error instanceof Error) || !alreadyHerPlace.has(error.message)) {
      throw error;
    }
    const clientId =
      principal.identity.kind === 'client'
        ? principal.identity.clientId
        : command.clientId;
    const hers =
      promotions.length === 0 || clientId === undefined
        ? null
        : await transaction.booking.findFirst({
            where: {
              id: { in: promotions.map(({ bookingId }) => bookingId) },
              clientId,
            },
            select: { id: true },
          });
    if (hers !== null) return hers;
    if (error.message === 'Session is full') return null;
    throw error;
  }
};
