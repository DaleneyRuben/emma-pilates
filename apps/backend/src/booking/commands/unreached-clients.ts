import type { Prisma } from '../../generated/prisma/client';
import {
  BookingCancellationCause,
  BookingState,
} from '../../generated/prisma/client';
import { reachableDevice } from '../../notifications/push/reachable-device';
import { clientPhotoOf, type ClientPhotoRef } from '../client/client-photo-of';

export type UnreachedClient = {
  clientId: string;
  name: string;
  phone: string | null;
  photo: ClientPhotoRef;
  /** Her class came from a Guest Pass, so it returns to no plan. */
  guest: boolean;
};

// Idea 7 (owner, 2026-12-23): the booked Clients of a Session just cancelled
// with no device the push notice can reach: notices off, never signed in, or
// signed out. It asks what the push dispatch asks, so the two always agree.
export const findUnreachedClients = async (
  transaction: Prisma.TransactionClient,
  input: { sessionId: string; at: Date },
): Promise<UnreachedClient[]> => {
  const bookings = await transaction.booking.findMany({
    where: {
      sessionId: input.sessionId,
      state: BookingState.CANCELLED,
      cancellationCause: BookingCancellationCause.SESSION_CANCELLED,
      client: {
        NOT: {
          account: {
            devices: {
              some: {
                ...reachableDevice(input.at),
                expoPushToken: { not: null },
              },
            },
          },
        },
      },
    },
    orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    select: {
      client: {
        select: {
          id: true,
          name: true,
          phone: true,
          profileImageAssetId: true,
        },
      },
      subscription: {
        select: {
          guestPasses: { where: { deletedAt: null }, select: { id: true } },
        },
      },
    },
  });
  return bookings.map(({ client, subscription }) => ({
    clientId: client.id,
    name: client.name,
    phone: client.phone,
    photo: clientPhotoOf(client.profileImageAssetId),
    guest: subscription.guestPasses.length > 0,
  }));
};
